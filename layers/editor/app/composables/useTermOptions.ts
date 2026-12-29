/**
 * The categories and tags the blog has, for the fields of a post. Loaded
 * once `wanted` is true, without holding anything up: the fields can be used
 * before.
 */
export function useTermOptions(wanted: Ref<boolean>) {
  const store = useCategoryStore()
  const { code } = useEditingLanguage()
  const { locale } = useI18n()

  const tree = useLazyAsyncData(`admin-term-tree-${code}`, () => store.loadCategories(), { immediate: false })
  const posts = useLazyAsyncData(`admin-term-posts-${code}`, () => store.loadPosts(), { immediate: false, default: () => [] as PostTerms[] })
  const requests = [tree, posts]

  function load() {
    for (const request of requests) if (request.status.value === 'idle' || request.status.value === 'error') void request.execute()
  }
  watch(wanted, (isWanted) => {
    if (isWanted) load()
  }, { immediate: true })

  return {
    load,
    categories: computed(() => categoryOptions(tree.data.value?.entries ?? [], posts.data.value, locale.value)),
    tags: computed(() => tagOptions(posts.data.value, locale.value)),
    loading: computed(() => requests.some(request => request.status.value === 'pending')),
    failed: computed(() => requests.some(request => request.status.value === 'error'))
  }
}
