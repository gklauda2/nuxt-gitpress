<script setup lang="ts">
// The language is part of the address (`?lang=en`): another language is another screen.
definePageMeta({ layout: 'admin', key: route => route.fullPath })

const { t } = useI18n()
const editing = useEditingLanguage()
const store = usePageStore()
const router = useRouter()
const stray = useStrayCopies('page', PAGES_DIR)

const stem = String(useRoute().params.stem)
const isNew = stem === 'new'

// The other pages are loaded along: two pages cannot share a slug, and the
// form says so before the save fails on it.
const { data, status, error, refresh } = useLazyAsyncData(`admin-page-${editing.code}-${stem}`, async () => {
  const [page, pages] = await Promise.all([isNew ? null : store.loadPage(stem), store.listPages()])
  // A page that does not exist in this language yet is written for the first
  // time, under the slug it has in the main language.
  const fresh = !isNew && !page && !editing.isMain && await store.hasOriginal(stem)
  if (!isNew && !page && !fresh) {
    // Somebody may have renamed it since.
    const now = await stray.follow(stem)
    if (now) void router.replace({ path: `/page/${now}`, query: editing.queryOf(editing.code) })
    throw new Error(t('editor.page.notFound'))
  }
  return { page, fresh, slugs: pages.map(entry => entry.stem) }
})

const title = computed(() => t(isNew ? 'editor.pages.new' : 'editor.common.pages'))

useSeoMeta({ title: () => t('editor.pageTitle', { title: title.value }), robots: 'noindex' })
</script>

<template>
  <LoadedScreen
    v-slot="{ loaded }"
    :title="title"
    :data="data"
    :status="status"
    :error="error"
    :failed="t('editor.page.notLoadable')"
    :retry="refresh"
  >
    <PageScreen :loaded="loaded" />
  </LoadedScreen>
</template>
