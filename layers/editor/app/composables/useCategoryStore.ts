/** The loaded version of `categories.yml`. Both fields are empty without a repository or while the file does not exist. */
export interface StoredCategories {
  raw: string
  sha: string
}

export interface LoadedCategories {
  // What the file says, not cleaned up yet.
  entries: CategoryEntry[]
  stored: StoredCategories
}

/**
 * Where the editor reads the tree of the categories from and where it writes
 * it to: `categories.yml` in the repository if one is configured, otherwise
 * the build (view only).
 */
export function useCategoryStore() {
  const { contentDir, canSave, target, client, guard } = useContentRepo()
  const blogText = useBlogText()
  const postStore = usePostStore()

  // Every language has its own categories, in its folder.
  const editing = useEditingLanguage()
  const stem = editing.dirOf(CATEGORIES_FILE.replace(/\.yml$/, ''))
  const path = `${contentDir}/${stem}.yml`

  async function loadCategories(): Promise<LoadedCategories> {
    if (!canSave.value) {
      return { entries: categoriesFromData(await queryCollection('categories').where('stem', '=', stem).first()), stored: { raw: '', sha: '' } }
    }
    const found = await guard(() => client().getFile(target.value, path))
    return { entries: categoriesFromYaml(found?.text ?? ''), stored: { raw: found?.text ?? '', sha: found?.sha ?? '' } }
  }

  /**
   * The categories of every post, drafts included: for the counts, and for
   * the categories the file does not name yet. Reads all posts, which takes
   * a while in a large blog.
   */
  async function loadPosts(): Promise<Array<{ categories: string[] }>> {
    return (await postStore.listPosts()).map(({ categories }) => ({ categories }))
  }

  /** Writes the tree as one commit. No post changes with it. */
  async function saveCategories(entries: CategoryEntry[], stored: StoredCategories): Promise<StoredCategories> {
    const raw = serializeCategories(entries, stored.raw)
    const sha = await guard(() => client().putFile(target.value, path, raw, blogText('editor.commit.categoriesChanged'), stored.sha || undefined))
    return { raw, sha }
  }

  return { canSave, loadCategories, loadPosts, saveCategories }
}
