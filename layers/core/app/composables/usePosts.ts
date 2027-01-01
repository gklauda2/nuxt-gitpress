import type { PostsCollectionItem } from '@nuxt/content'
import type { CategoryEntry } from '../../shared/utils/categoryTree'
import type { PostIndexEntry, TermKind } from '../../shared/utils/postIndex'
import type { PermalinkParts } from '../../shared/utils/permalinks'
import { permalinks } from '#build/permalinks.mjs'
import { languageFolder } from '../../../../languages.mjs'

// How the public pages get their posts
//
// A page is built statically, and everything its data handlers return is
// shipped with it (`_payload.json`). So no handler returns the collection:
// each one reads the light index of all posts (no text), works out which
// posts the page shows, fetches only those with their text and returns just
// that. What scales with the number of posts stays on the server.
//
// Every key names the page and its parameters. Pages built ahead keep their
// data under these keys, and a visitor moving from one to the next gets the
// stored data of the target instead of a new query.
//
// The raw text (`rawbody`) is never queried here: it exists only for the
// editor.
//
// A blog in several languages keeps the posts of every language but the main
// one in a folder of its name, and the same file name in two folders is the
// same post in two languages (they also share the number). Every query names
// the folder it asks for, and every key carries it: `language` is that
// folder, empty for the main language and for a blog with one.
//
// Drafts are left out where the index is read. Every list, the neighbours of
// a post, the sidebar and the search are worked out from the index, and a
// post that is not in it has no page.

const INDEX_FIELDS = ['postId', 'stem', 'slug', 'title', 'description', 'date', 'pinned', 'featured', 'categories', 'tags'] as const
const LIST_FIELDS = ['postId', 'stem', 'slug', 'title', 'date', 'image', 'imageThumb', 'imageSrcset', 'imageWidth', 'imageHeight', 'pinned', 'body', 'excerpt'] as const
const POST_FIELDS = ['postId', 'stem', 'slug', 'title', 'description', 'date', 'image', 'imageThumb', 'imageSrcset', 'imageWidth', 'imageHeight', 'pinned', 'categories', 'tags', 'body'] as const
const SLIDE_FIELDS = ['postId', 'stem', 'slug', 'title', 'description', 'date', 'image', 'featuredImage'] as const

/** What `PostCard` renders: an entry of a list (excerpt, or the text if there is none) or a whole post. */
export type PostCardItem
  = Pick<PostsCollectionItem, 'postId' | 'stem' | 'title' | 'date'>
    & Partial<Pick<PostsCollectionItem, 'slug' | 'image' | 'imageThumb' | 'imageSrcset' | 'imageWidth' | 'imageHeight' | 'pinned' | 'categories' | 'tags' | 'body' | 'excerpt'>>

/** What a slide of the slider renders. */
export type FeaturedSlide = Pick<PostsCollectionItem, 'postId' | 'stem' | 'title' | 'description' | 'image' | 'featuredImage'> & Partial<Pick<PostsCollectionItem, 'slug'>>

/** An entry of the search index and of the search results. */
export type SearchEntry = Pick<PostIndexEntry, 'postId' | 'stem' | 'slug' | 'title' | 'description' | 'date' | 'categories' | 'tags'>

export interface PostPageData {
  posts: PostCardItem[]
  // Number of all posts of the list, for the pagination.
  total: number
}

// While the site is built, thousands of pages ask for the same index in one
// process and the content cannot change in between: it is read once. A
// running server (development, admin instance) reads it per request.
const indexOfBuild = new Map<string, Promise<PostIndexEntry[]>>()

/** The posts of a language: those in its folder. */
function postsOf(language: string) {
  return queryCollection('posts').where('stem', 'LIKE', `${languageFolder(language, 'posts')}/%`)
}

/** Marks the keys of a language, so that the data of two never meet. */
const keyOf = (language: string, key: string) => (language ? `${language}:${key}` : key)

function fetchPostIndex(language: string): Promise<PostIndexEntry[]> {
  const load = () => postsOf(language).where('draft', '=', false).select(...INDEX_FIELDS).all() as Promise<PostIndexEntry[]>
  if (!import.meta.prerender) return load()
  if (!indexOfBuild.has(language)) indexOfBuild.set(language, load())
  return indexOfBuild.get(language)!
}

// The tree of the categories, read once per build like the index.
const categoriesOfBuild = new Map<string, Promise<CategoryEntry[]>>()

function fetchCategoryEntries(language: string): Promise<CategoryEntry[]> {
  const load = async (): Promise<CategoryEntry[]> => {
    const file = await queryCollection('categories').where('stem', '=', languageFolder(language, 'categories')).first()
    return file?.categories ?? []
  }
  if (!import.meta.prerender) return load()
  if (!categoriesOfBuild.has(language)) categoriesOfBuild.set(language, load())
  return categoriesOfBuild.get(language)!
}

/** The given posts as list entries, in the order of `ids`. */
async function fetchListItems(ids: number[], language: string): Promise<PostCardItem[]> {
  if (!ids.length) return []
  const rows = await postsOf(language).where('postId', 'IN', ids).select(...LIST_FIELDS).all()

  // A list entry shows the excerpt and falls back to the text only for a post
  // without excerpt marker. The text of the others would be shipped unused.
  return orderByIds(rows, ids).map(row => (row.excerpt ? { ...row, body: undefined } : row))
}

/** Runs something outside of a component as if it were called in one. */
type InContext = <T>(run: () => T | Promise<T>) => Promise<T>
function useContextRunner(): InContext {
  const nuxtApp = useNuxtApp()
  return async run => await nuxtApp.runWithContext(run)
}

async function fetchPostListPage(page: number, perPage: number, language: string, inContext: InContext): Promise<PostPageData> {
  const listed = sortForList(await inContext(() => fetchPostIndex(language)))
  const ids = pageSlice(listed, page, perPage).map(post => post.postId)
  return { posts: await inContext(() => fetchListItems(ids, language)), total: listed.length }
}

/** One page of the post list: pinned posts first, then newest first. */
export async function usePostListPage(page: number, perPage: number) {
  const inContext = useContextRunner()
  const language = useContentLanguage().value

  const { data } = await useAsyncData(keyOf(language, `post-list-${page}`), () => fetchPostListPage(page, perPage, language, inContext))

  return computed<PostPageData>(() => data.value ?? { posts: [], total: 0 })
}

/** Loads the posts of a further page of a list; fails if they cannot be had. */
export type LoadPage = (page: number) => Promise<PostCardItem[]>

/**
 * The data a page built ahead keeps for itself, without going there. On a
 * built site they are all there is: a query would fetch every post of the
 * blog into the browser.
 */
function usePageData() {
  const nuxtApp = useNuxtApp()
  return async <T>(key: string, path: string, query: () => Promise<T>): Promise<T> => {
    const stored = (await nuxtApp.runWithContext(() => loadPayload(path)))?.data?.[key] as T | undefined
    if (stored) return stored
    if (nuxtApp.payload.prerenderedAt) throw new Error(`no data for ${path}`)
    return query()
  }
}

/** Loads further pages of the post list. */
export function usePostListLoader(perPage: number, pageTo: (page: number) => string): LoadPage {
  const inContext = useContextRunner()
  const language = useContentLanguage().value
  const pageData = usePageData()
  return async page => (await pageData(keyOf(language, `post-list-${page}`), pageTo(page), () => fetchPostListPage(page, perPage, language, inContext))).posts
}

/** Loads further pages of a category or a tag. */
export function useTermLoader(kind: TermKind, slug: string, perPage: number, pageTo: (page: number) => string): LoadPage {
  const inContext = useContextRunner()
  const language = useContentLanguage().value
  const pageData = usePageData()
  return async page => (await pageData(keyOf(language, `term-${kind}-${slug}-${page}`), pageTo(page), () => fetchTermPage(kind, slug, page, perPage, language, inContext))).posts
}

/** The featured posts for the slider, newest first. */
export async function useFeaturedPosts() {
  const language = useContentLanguage().value

  const { data } = await useAsyncData(keyOf(language, 'featured-posts'), async (): Promise<FeaturedSlide[]> => {
    const rows = await postsOf(language).where('featured', '=', true).where('draft', '=', false).select(...SLIDE_FIELDS).all()
    return sortByDate(rows).map(({ date: _date, ...slide }) => slide)
  })

  return computed(() => data.value ?? [])
}

async function fetchTermPage(kind: TermKind, slug: string, page: number, perPage: number, language: string, inContext: InContext): Promise<PostPageData & { name: string }> {
  const [index, entries] = await Promise.all([inContext(() => fetchPostIndex(language)), kind === 'category' ? inContext(() => fetchCategoryEntries(language)) : []])
  const sorted = sortByDate(index)
  const branch = categoryBranch(entries, slug)
  const matching = branch.size
    ? sorted.filter(post => post.categories.some(name => branch.has(termSlug(name))))
    : postsOfTerm(sorted, kind, slug)
  if (!matching.length) return { name: '', posts: [], total: 0 }

  const ids = pageSlice(matching, page, perPage).map(post => post.postId)
  return {
    // A category that only has posts through the ones below it is named by the tree alone.
    name: categoryName(entries, slug) ?? termName(matching, kind, slug),
    posts: await inContext(() => fetchListItems(ids, language)),
    total: matching.length
  }
}

/**
 * One page of a category or a tag, newest first. A category also shows the
 * posts of the categories below it. `name` is empty when no post has the term.
 */
export async function useTermPage(kind: TermKind, slug: string, page: number, perPage: number) {
  const inContext = useContextRunner()
  const language = useContentLanguage().value

  const { data } = await useAsyncData(keyOf(language, `term-${kind}-${slug}-${page}`), () => fetchTermPage(kind, slug, page, perPage, language, inContext))

  return computed(() => data.value ?? { name: '', posts: [], total: 0 })
}

/**
 * The post an address names, with its text, and title and address of its
 * neighbours. `parts` is what the route took out of the address; which of
 * them identify the post is a matter of the pattern (`matchesPermalink`).
 */
export async function usePostPage(parts: PermalinkParts) {
  const nuxtApp = useNuxtApp()
  const language = useContentLanguage().value
  const code = useLanguageCode().value
  const key = keyOf(language, `post-${PERMALINK_TOKENS.map(token => parts[token] ?? '').join('|')}`)

  const { data } = await useAsyncData(key, async () => {
    // All started before the first wait: a query needs the context it was called in.
    const others = otherLanguages(code)
    const [index, ...indexes] = await Promise.all([fetchPostIndex(language), ...others.map(other => fetchPostIndex(other.folder))])
    const found = index!.find(post => matchesPermalink(permalinks.post, parts, post))
    if (!found) return null
    const postId = found.postId
    const { older, newer } = postNeighbours(index!, postId)

    // The same file name in the folder of another language is this post
    // there; its address may carry another name.
    const fileName = found.stem.split('/').pop()
    const translations: Record<string, string> = {}
    others.forEach((other, at) => {
      const same = indexes[at]!.find(post => post.stem.split('/').pop() === fileName)
      if (same) translations[other.code] = postPath(same)
    })

    const post = await nuxtApp.runWithContext(() =>
      postsOf(language).where('postId', '=', postId).select(...POST_FIELDS).first()
    )
    return post ? { post, older, newer, translations } : null
  })

  return data
}

/** The most recent posts as links, for the sidebar. */
export async function useRecentPosts(count: number) {
  const language = useContentLanguage().value

  const { data } = await useAsyncData(keyOf(language, `recent-posts-${count}`), async () => recentPosts(await fetchPostIndex(language), count))

  return computed(() => data.value ?? [])
}

/** The categories as a tree with their number of posts, for the sidebar. Categories without a post are left out. */
export async function useCategoryTree() {
  const { locale } = useI18n()
  const language = locale.value
  const folder = useContentLanguage().value

  const { data } = await useAsyncData(keyOf(folder, 'category-tree'), async () => {
    const [index, entries] = await Promise.all([fetchPostIndex(folder), fetchCategoryEntries(folder)])
    return withoutEmptyCategories(categoryTree(entries, index, language))
  })

  return computed(() => data.value ?? [])
}

/**
 * The index the search page filters in the browser: title, description, date,
 * address, categories and tags of every post, newest first. It carries no
 * text, so the search does not cover the full text of the posts. Only the
 * search page loads it.
 */
export async function useSearchIndex() {
  const language = useContentLanguage().value

  const { data } = await useAsyncData(keyOf(language, 'search-index'), async (): Promise<SearchEntry[]> =>
    sortByDate(await fetchPostIndex(language)).map(post => ({
      postId: post.postId,
      stem: post.stem,
      slug: post.slug,
      title: post.title,
      description: post.description,
      date: post.date,
      categories: post.categories,
      tags: post.tags
    }))
  )

  return computed(() => data.value ?? [])
}
