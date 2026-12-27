import type { StoredFile } from './useContentFiles'

export interface PageSummary {
  // File name without extension, which is the slug: `about`
  stem: string
  title: string
  isDraft: boolean
  // The file behind the entry, so that the list can delete the page without loading it again.
  stored: StoredFile
}

/**
 * Where the editor reads static pages from and where it writes them to: the
 * repository if one is configured, otherwise the build (view only). Same
 * rules as for posts, see `usePostStore`.
 */
export function usePageStore() {
  const editing = useEditingLanguage()
  const files = useContentFiles(PAGES_DIR)
  const dir = editing.dirOf(PAGES_DIR)
  // The same page in the other languages has the same file name there.
  const otherFiles = editing.others.map(language => ({ language, dir: editing.dirOf(PAGES_DIR, language), files: useContentFiles(PAGES_DIR, language) }))
  const { t } = useNuxtApp().$i18n
  const blogText = useBlogText()

  const stemOf = (stem: string) => stem.slice(stem.lastIndexOf('/') + 1)

  async function listPages(): Promise<PageSummary[]> {
    if (!files.canSave.value) {
      const pages = await queryCollection('pages').where('stem', 'LIKE', `${dir}/%`).select('stem', 'title', 'draft').all()
      return pages.map(page => ({ stem: stemOf(page.stem), title: page.title ?? '', isDraft: page.draft, stored: { stem: stemOf(page.stem), raw: '', sha: '' } }))
    }

    return (await files.list()).map((stored) => {
      const draft = pageDraftFromFile(stored.stem, stored.raw)
      return { stem: stored.stem, title: draft.title, isDraft: draft.isDraft, stored }
    })
  }

  /** `null` if the page does not exist. */
  async function loadPage(stem: string): Promise<{ draft: PageDraft, stored: StoredFile } | null> {
    if (!files.canSave.value) {
      const page = await queryCollection('pages').where('stem', '=', `${dir}/${stem}`).select('title', 'slug', 'description', 'draft', 'rawbody').first()
      if (!page) return null
      const draft: PageDraft = {
        slug: stem,
        addressSlug: page.slug ?? '',
        title: page.title ?? '',
        description: page.description ?? '',
        isDraft: page.draft,
        markdown: stripFrontmatter(page.rawbody ?? '')
      }
      return { draft, stored: { stem, raw: '', sha: '' } }
    }

    const stored = await files.load(stem)
    return stored && { draft: pageDraftFromFile(stem, stored.raw), stored }
  }

  /**
   * Writes the draft as a commit. `stored` is the loaded version, `null` for
   * a new page. If the slug changed, the file moves: the new one is created,
   * after that the old one disappears.
   */
  async function savePage(draft: PageDraft, stored: StoredFile | null): Promise<StoredFile> {
    return await files.write(draft.slug, serializePageFile(draft, stored?.raw), stored, {
      created: blogText('editor.commit.pageCreated', { title: draft.title }),
      changed: blogText('editor.commit.pageChanged', { title: draft.title }),
      oldFileRemoved: blogText('editor.commit.oldFileRemoved', { title: draft.title }),
      exists: t('editor.page.errors.exists'),
      oldFileNotRemoved: file => t('editor.page.errors.oldFileNotRemoved', { file })
    })
  }

  /** Whether the page exists in the main language: only then can it be written in another one. */
  async function hasOriginal(stem: string): Promise<boolean> {
    const original = otherFiles.find(other => other.language === editing.main)
    if (!original) return false
    if (!files.canSave.value) return !!(await queryCollection('pages').where('stem', '=', `${original.dir}/${stem}`).select('stem').first())
    return !!(await original.files.load(stem))
  }

  /** In which of the other languages the page exists. */
  async function translationsOf(stem: string): Promise<string[]> {
    const found = await Promise.all(otherFiles.map(async (other) => {
      if (!files.canSave.value) return !!(await queryCollection('pages').where('stem', '=', `${other.dir}/${stem}`).select('stem').first())
      return !!(await other.files.load(stem))
    }))
    return otherFiles.filter((_other, at) => found[at]).map(other => other.language)
  }

  /** A page that got a new slug has a new file name; the same page in the other languages follows. */
  async function renameTranslations(oldStem: string, slug: string): Promise<void> {
    for (const other of otherFiles) {
      const stored = await other.files.load(oldStem)
      if (!stored) continue
      const translation = { ...pageDraftFromFile(oldStem, stored.raw), slug }
      await other.files.write(slug, serializePageFile(translation, stored.raw), stored, {
        created: blogText('editor.commit.pageCreated', { title: translation.title }),
        changed: blogText('editor.commit.pageChanged', { title: translation.title }),
        oldFileRemoved: blogText('editor.commit.oldFileRemoved', { title: translation.title }),
        exists: t('editor.page.errors.exists'),
        oldFileNotRemoved: file => t('editor.page.errors.oldFileNotRemoved', { file })
      })
    }
  }

  /** Removes the file of the page as a commit, and after it the same page in the other languages. */
  async function deletePage(stored: StoredFile, title: string): Promise<void> {
    await files.remove(stored, blogText('editor.commit.pageDeleted', { title }))
    for (const other of otherFiles) {
      const translation = await other.files.load(stored.stem)
      if (translation) await other.files.remove(translation, blogText('editor.commit.pageDeleted', { title: pageDraftFromFile(stored.stem, translation.raw).title || title }))
    }
  }

  return { canSave: files.canSave, listPages, loadPage, hasOriginal, translationsOf, renameTranslations, savePage, deletePage }
}
