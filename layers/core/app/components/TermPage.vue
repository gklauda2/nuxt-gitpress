<script setup lang="ts">
// Addresses of the site, in the language of the page.
const inSite = useSitePath()

const { blog } = useAppConfig()
import type { TermKind } from '../../shared/utils/postIndex'

const props = defineProps<{
  kind: TermKind
  slug: string
  page: number
}>()

const { t } = useI18n()
const settings = await useBlogSettings()
const pageTo = (target: number) => inSite(termPagePath(props.kind, props.slug, target))
const load = useTermLoader(props.kind, props.slug, settings.value.postsPerPage, pageTo)
const term = await useTermPage(props.kind, props.slug, props.page, settings.value.postsPerPage)

if (!term.value.total || props.page > pageCount(term.value.total, settings.value.postsPerPage)) {
  throw createError({ statusCode: 404, statusMessage: t('error.pageNotFound'), fatal: true })
}

const label = computed(() => props.kind === 'category' ? t('term.category') : t('term.tag'))

const pageTitle = computed(() => [
    `${label.value}: ${term.value.name}`,
    ...(props.page > 1 ? [t('list.pageTitle', { page: props.page })] : []),
  settings.value.title
].join(' – '))
useSeoMeta({ title: pageTitle, ogTitle: pageTitle })
</script>

<template>
  <div>
    <h1 :class="blog.ui.heading.root">
      <span :class="blog.ui.heading.label">{{ label }}:</span> <bdi>{{ term.name }}</bdi>
    </h1>
    <PostList
      :posts="term.posts"
      :page="page"
      :per-page="settings.postsPerPage"
      :total="term.total"
      :page-to="pageTo"
      :load="load"
    />
  </div>
</template>
