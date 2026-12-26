<script setup lang="ts">
// A static page, for whatever route led to it.
const props = defineProps<{
  slug: string
}>()

const { t } = useI18n()
const settings = await useBlogSettings()

// Only what the page shows: the raw text (`rawbody`) exists for the editor
// and would bloat the page.
const { data: page } = await useAsyncData(`page-${props.slug}`, () =>
  queryCollection('pages').path(`/pages/${props.slug}`).where('draft', '=', false).select('title', 'description', 'body').first()
)

if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: t('error.pageNotFound'), fatal: true })
}

useSeoMeta({
  title: () => `${page.value?.title} – ${settings.value.title}`,
  description: () => page.value?.description,
  ogTitle: () => page.value?.title,
  ogDescription: () => page.value?.description
})
</script>

<template>
  <PageArticle
    v-if="page"
    :page="page"
  />
</template>
