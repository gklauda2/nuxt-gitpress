<script setup lang="ts">
import { languageFolder } from '../../../../languages.mjs'

// A static page, for whatever route led to it.
const props = defineProps<{
  slug: string
}>()

const { t } = useI18n()
const settings = await useBlogSettings()

// Only what the page shows: the raw text (`rawbody`) exists for the editor
// and would bloat the page.
const language = useContentLanguage().value
const code = useLanguageCode().value
const folder = languageFolder(language, 'pages')

const { data: page } = await useAsyncData(`page-${language}-${props.slug}`, async () => {
  // Both are started before the first wait: a query needs the context it was called in.
  const others = otherLanguages(code)
  const [found, ...same] = await Promise.all([
    queryCollection('pages').path(`/${folder}/${props.slug}`).where('draft', '=', false).select('title', 'description', 'body').first(),
    ...others.map(other => queryCollection('pages').path(`/${languageFolder(other.folder, 'pages')}/${props.slug}`).where('draft', '=', false).select('title').first())
  ])
  // The same file name in the folder of another language is this page there.
  return found ? { ...found, translations: others.filter((_other, at) => !!same[at]).map(other => other.code) } : null
})

useTranslations(() => page.value?.translations ?? [], () => `/${props.slug}/`)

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
  <div v-if="page">
    <PageArticle :page="page" />
    <TranslationLinks v-if="isMultilingual" />
  </div>
</template>
