import type { GithubFileChange } from '../utils/githubClient'
import type { FileName, StoredFile } from './useContentFiles'

export interface PostSummary {
  // File name without extension: `2026-08-19-my-post`
  stem: string
  postId: number
  title: string
  date: string
  categories: string[]
  tags: string[]
  pinned: boolean
  featured: boolean
  isDraft: boolean
  // The file behind the entry, for switching a flag or deleting the post.
  // Without its text (`raw`) where the list knows the post from the build.
  stored: StoredFile
}

/** A post as the list of all posts names it: without its content. */
export type PostEntry = FileName

/** One section of a post, as the search window shows it. */
export interface PostSearchSection {
  id: string
  stem: string
  title: string
  /** Heading of the section, if it is not the beginning of the post. */
  heading?: string
  text: string
}

/** A loaded post together with what saving needs to know about the file. */
export type StoredPost = StoredFile

// Asked for once: it only changes with a new build of the administration.
let postIndex: Promise<PostIndex> | undefined

function loadPostIndex(): Promise<PostIndex> {
  // Without it every post is read from GitHub: slower, but all the same.
  postIndex ??= $fetch<PostIndex>('/api/post-index').catch(() => {
    postIndex = undefined
    return {}
  })
  return postIndex
}

// Posts the index does not know, once they were read: after a large import
// that can be the whole blog.
const readPosts: PostIndex = {}

/** The two switches of a post that the list changes directly. */
export type PostFlag = 'featured' | 'pinned'

/**
 * Where the editor reads posts from and where it writes them to.
 *
 * With a configured repository that is GitHub, for reading as well: the
 * build of the site lags one deploy behind every save and would otherwise
 * show what was just saved in the old version. Without a repository the
 * editor reads the posts from the build and cannot save.
 */
export function usePostStore() {
  const editing = useEditingLanguage()
  const files = useContentFiles(POSTS_DIR)
  // The folder of the posts in the build: `posts`, or `en/posts`.
  const dir = editing.dirOf(POSTS_DIR)
  const builtPosts = () => queryCollection('posts').where('stem', 'LIKE', `${dir}/%`)
  // The same post in the other languages has the same file name there.
  const otherFiles = editing.others.map(language => ({ language, dir: editing.dirOf(POSTS_DIR, language), files: useContentFiles(POSTS_DIR, language) }))
  const { t } = useNuxtApp().$i18n
  const blogText = useBlogText()

  function summary(stored: StoredFile, draft: PostDraft): PostSummary {
    return {
      stem: stored.stem,
      postId: draft.postId,
      title: draft.title,
      date: draft.date,
      categories: draft.categories,
      tags: draft.tags,
      pinned: draft.pinned,
      featured: draft.featured,
      isDraft: draft.isDraft,
      stored
    }
  }

  /** The categories and tags of every post, drafts included. */
  async function listTerms(): Promise<PostTerms[]> {
    const posts = files.canSave.value ? await loadSummaries(await files.names()) : await builtPosts().select('categories', 'tags').all()
    return posts.map(({ categories, tags }) => ({ categories: asList(categories), tags: asList(tags) }))
  }

  const stemOf = (collectionStem: string) => collectionStem.slice(collectionStem.lastIndexOf('/') + 1)

  /**
   * All posts by name only, newest first: the file name begins with the date.
   * One request, however many posts there are; the list reads the content of
   * the page it shows with `loadSummaries`.
   */
  async function listEntries(): Promise<PostEntry[]> {
    const entries = files.canSave.value
      ? await files.names()
      : (await builtPosts().select('stem').all()).map(post => ({ stem: stemOf(post.stem), sha: '' }))
    return entries.sort((a, b) => b.stem.localeCompare(a.stem))
  }

  /**
   * The posts behind some entries of `listEntries`. The build knows most of
   * them; only those added or changed since are read. In a blog with a
   * thousand posts, reading all of them takes many seconds.
   */
  async function loadSummaries(entries: PostEntry[]): Promise<PostSummary[]> {
    if (!entries.length) return []
    if (files.canSave.value) {
      const index = await loadPostIndex()
      const keyOf = (entry: PostEntry) => postIndexKey(entry.stem, entry.sha)
      const known = (entry: PostEntry) => index[keyOf(entry)] ?? readPosts[keyOf(entry)]
      const read = new Map((await files.read(entries.filter(entry => !known(entry)))).map(file => [keyOf(file), summary(file, draftFromFile(file.stem, file.raw))]))
      return entries.flatMap((entry) => {
        const post = known(entry)
        if (post) return [{ ...post, stem: entry.stem, stored: { ...entry, raw: '' } }]
        const fresh = read.get(keyOf(entry))
        if (!fresh) return []
        const { stem: _stem, stored: _stored, ...kept } = fresh
        readPosts[keyOf(entry)] = kept
        return [fresh]
      })
    }
    const posts = await queryCollection('posts')
      .where('stem', 'IN', entries.map(entry => `${dir}/${entry.stem}`))
      .select('stem', 'postId', 'title', 'date', 'categories', 'tags', 'pinned', 'featured', 'draft')
      .all()
    return posts.map((post) => {
      const stem = stemOf(post.stem)
      return {
        stem,
        postId: post.postId,
        title: post.title ?? '',
        date: post.date || stem.slice(0, 10),
        categories: [...post.categories],
        tags: [...post.tags],
        pinned: post.pinned,
        featured: post.featured,
        isDraft: post.draft,
        stored: { stem, raw: '', sha: '' }
      }
    })
  }

  /**
   * What the search window looks through itself: the text of posts, cut into
   * sections, as the build of this instance holds it. The published posts
   * are searched in the index of the public site (usePagefind), which is
   * rewritten with every publication; that leaves the drafts, which have no
   * page there (`draftsOnly`). Without that index it is every post.
   *
   * Posts added since the build are found by title and categories only, and
   * a draft changed since by its old wording, until the next build.
   */
  async function searchSections(draftsOnly: boolean): Promise<PostSearchSection[]> {
    const [all, sections] = await Promise.all([
      builtPosts().select('path', 'stem', 'title', 'draft').all(),
      queryCollectionSearchSections('posts')
    ])
    const built = draftsOnly ? all.filter(post => post.draft) : all
    const byPath = new Map(built.map(post => [post.path, post]))
    const result: PostSearchSection[] = sections.flatMap((section) => {
      const post = byPath.get(section.id.split('#')[0] ?? '')
      if (!post) return []
      const title = post.title ?? ''
      return [{
        id: section.id,
        stem: stemOf(post.stem),
        title,
        heading: section.level > 1 && section.title !== title ? section.title : undefined,
        text: section.content
      }]
    })
    if (files.canSave.value) {
      const known = new Set(all.map(post => stemOf(post.stem)))
      const added = (await files.names()).filter(entry => !known.has(entry.stem))
      for (const post of await loadSummaries(added)) {
        result.push({ id: post.stem, stem: post.stem, title: post.title, text: post.categories.join(' · ') })
      }
    }
    return result
  }

  /** The next free number for a new post, over all languages. */
  async function nextPostId(): Promise<number> {
    let posts: Array<{ postId: number }>
    if (files.canSave.value) {
      const names = await Promise.all([files, ...otherFiles.map(other => other.files)].map(folder => folder.names()))
      // The index as well: the number of a post deleted since stays taken.
      posts = [...Object.values(await loadPostIndex()), ...await loadSummaries(names.flat())]
    } else {
      posts = await queryCollection('posts').select('postId').all()
    }
    return posts.reduce((highest, post) => Math.max(highest, post.postId), 0) + 1
  }

  /** `null` if the post does not exist. */
  async function loadPost(stem: string): Promise<{ draft: PostDraft, stored: StoredPost } | null> {
    if (!files.canSave.value) {
      const post = await queryCollection('posts').where('stem', '=', `${dir}/${stem}`).first()
      if (!post) return null
      const draft: PostDraft = {
        postId: post.postId,
        slug: postSlug(post.stem),
        addressSlug: post.slug ?? '',
        title: post.title ?? '',
        description: post.description ?? '',
        date: post.date || stem.slice(0, 10),
        image: post.image ?? '',
        categories: [...post.categories],
        tags: [...post.tags],
        featured: post.featured,
        featuredImage: post.featuredImage ?? '',
        pinned: post.pinned,
        isDraft: post.draft,
        markdown: stripFrontmatter(post.rawbody ?? '')
      }
      return { draft, stored: { stem, raw: '', sha: '' } }
    }

    const stored = await files.load(stem)
    return stored && { draft: draftFromFile(stem, stored.raw), stored }
  }

  /**
   * Writes the draft as a commit. `stored` is the loaded version, `null` for
   * a new post. If date or slug change, the file name changes: then the new
   * file is created, after that the old one disappears.
   */
  async function savePost(draft: PostDraft, stored: StoredPost | null): Promise<StoredPost> {
    const stem = postFileStem(draft)
    // The same post in the other languages keeps the same file name: a
    // rename moves them in the same commit.
    const alongside = stored && stored.stem !== stem ? await translationMoves(stored.stem, draft) : []
    return await files.write(stem, serializePostFile(draft, stored?.raw), stored, {
      created: blogText('editor.commit.postCreated', { title: draft.title }),
      changed: blogText('editor.commit.postChanged', { title: draft.title }),
      exists: t('editor.post.errors.exists')
    }, alongside)
  }

  /**
   * Switches "featured" or "pinned" of a post as one commit, without touching
   * anything else in the file. Returns the entry as it is afterwards.
   */
  async function setFlag(post: PostSummary, flag: PostFlag, value: boolean): Promise<PostSummary> {
    // A post the list knows from the build comes without its text.
    const file = post.stored.raw ? post.stored : (await files.read([post.stored]))[0]
    if (!file) throw new Error(t('editor.errors.conflict'))
    const draft = { ...draftFromFile(post.stem, file.raw), [flag]: value }
    const messages: Record<PostFlag, string> = {
      featured: value
        ? blogText('editor.commit.postFeatured', { title: draft.title })
        : blogText('editor.commit.postUnfeatured', { title: draft.title }),
      pinned: value
        ? blogText('editor.commit.postPinned', { title: draft.title })
        : blogText('editor.commit.postUnpinned', { title: draft.title })
    }
    const stored = await files.update(file, serializePostFile(draft, file.raw), messages[flag])
    return summary(stored, draft)
  }

  /**
   * The post as the main language has it, for a text that is written in
   * another language for the first time. `null` if it does not exist there.
   */
  async function loadOriginal(stem: string): Promise<PostDraft | null> {
    const original = otherFiles.find(other => other.language === editing.main)
    if (!original) return null
    if (!files.canSave.value) {
      const post = await queryCollection('posts').where('stem', '=', `${original.dir}/${stem}`).first()
      if (!post) return null
      return { ...emptyDraft(post.postId, post.date), slug: postSlug(post.stem), image: post.image ?? '', featuredImage: post.featuredImage ?? '', featured: post.featured, pinned: post.pinned }
    }
    const stored = await original.files.load(stem)
    if (!stored) return null
    const draft = draftFromFile(stem, stored.raw)
    return { ...emptyDraft(draft.postId, draft.date), slug: draft.slug, image: draft.image, featuredImage: draft.featuredImage, featured: draft.featured, pinned: draft.pinned }
  }

  /** In which of the other languages the post exists. */
  async function translationsOf(stem: string): Promise<string[]> {
    const found = await Promise.all(otherFiles.map(async (other) => {
      if (!files.canSave.value) return !!(await queryCollection('posts').where('stem', '=', `${other.dir}/${stem}`).select('stem').first())
      return !!(await other.files.load(stem))
    }))
    return otherFiles.filter((_other, at) => found[at]).map(other => other.language)
  }

  /**
   * A post that got a new date or slug has a new file name. The same post in
   * the other languages follows, so that they stay one post: one more
   * commit or two per language that has it.
   */
  async function translationMoves(oldStem: string, draft: Pick<PostDraft, 'date' | 'slug'>): Promise<GithubFileChange[]> {
    const changes = await Promise.all(otherFiles.map(async (other) => {
      const stored = await other.files.load(oldStem)
      if (!stored) return []
      const translation = { ...draftFromFile(oldStem, stored.raw), date: draft.date, slug: draft.slug }
      return await other.files.moves(stored, postFileStem(translation), serializePostFile(translation, stored.raw), t('editor.post.errors.exists'))
    }))
    return changes.flat()
  }

  /** Removes the file of the post as a commit, and after it the same post in the other languages. */
  async function deletePost(stored: StoredPost, title: string): Promise<void> {
    await files.remove(stored, blogText('editor.commit.postDeleted', { title }))
    for (const other of otherFiles) {
      const translation = await other.files.load(stored.stem)
      if (translation) await other.files.remove(translation, blogText('editor.commit.postDeleted', { title: draftFromFile(stored.stem, translation.raw).title || title }))
    }
  }

  return { canSave: files.canSave, listTerms, listEntries, loadSummaries, searchSections, nextPostId, loadPost, loadOriginal, translationsOf, savePost, setFlag, deletePost }
}
