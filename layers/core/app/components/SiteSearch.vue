<script setup lang="ts">
// The search window of the site. `UContentSearchButton` opens it, and so does
// the keyboard shortcut. It searches the whole text of the posts and pages
// (usePagefind); the index is loaded in pieces with the first search, so a
// visitor who never searches loads nothing for it. Until something is typed,
// the newest posts are there; they are in the data of the page, the same ones
// as in the sidebar box for them.
const RECENT_POSTS = 5

const { t } = useI18n()
const inSite = useSitePath()
const { search, unavailable } = usePagefind()
const recent = await useRecentPosts(RECENT_POSTS)

const term = ref('')
const hits = shallowRef<SearchHit[]>([])
const loading = ref(false)

watch(term, async (value) => {
  const wanted = value.trim()
  if (!wanted) {
    hits.value = []
    loading.value = false
    return
  }
  loading.value = true
  const found = await search(wanted)
  // A newer search is under way: it will fill the list.
  if (found === null) return
  hits.value = found
  loading.value = false
})

const posts = computed(() => term.value.trim()
  ? hits.value.map(hit => ({ id: hit.url, label: hit.title, labelHtml: hit.titleHtml, suffix: hit.excerpt, suffixHtml: hit.excerptHtml, to: hit.url, locale: false as const }))
  : recent.value.map(post => ({ id: String(post.postId), label: post.title, to: inSite(postPath(post)), locale: false as const })))

// The hits are final as they come: the window must not filter them again.
const groups = computed(() => [{
  id: 'pages',
  label: t('search.posts'),
  ignoreFilter: true,
  items: unavailable.value && term.value.trim()
    ? [{ id: 'unavailable', label: t('search.unavailable'), disabled: true }]
    : posts.value
}])
</script>

<template>
  <ClientOnly>
    <LazyUContentSearch
      v-model:search-term="term"
      :groups="groups"
      :loading="loading"
      :color-mode="false"
      :placeholder="t('search.placeholder')"
      :title="t('search.title')"
      :description="t('search.label')"
    />
  </ClientOnly>
</template>
