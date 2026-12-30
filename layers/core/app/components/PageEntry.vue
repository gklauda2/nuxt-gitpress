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

const nuxtApp = useNuxtApp()

const { data: page } = await useAsyncData(`page-${language}-${props.slug}`, async () => {
  // All started before the first wait: a query needs the context it was called in.
  const others = otherLanguages(code)
  const [own, ...lists] = await Promise.all([pageNames(folder), ...others.map(other => pageNames(languageFolder(other.folder, 'pages')))])
  const entry = own!.find(page => pageAddressName(page) === props.slug)
  if (!entry) return null
  const found = await nuxtApp.runWithContext(() => queryCollection('pages').where('stem', '=', entry.stem).select('title', 'description', 'body').first())
  if (!found) return null
  // The same file name in the folder of another language is this page
  // there; its address may carry another name.
  const fileName = entry.stem.split('/').pop()
  const translations: Record<string, string> = {}
  others.forEach((other, at) => {
    const same = lists[at]!.find(page => page.stem.split('/').pop() === fileName)
    if (same) translations[other.code] = `/${pageAddressName(same)}/`
  })
  return { ...found, translations }
})

const inSite = useSitePath()
useMarkdownPage(() => inSite(`/${props.slug}/`))

useTranslations(() => page.value?.translations ?? {}, () => `/${props.slug}/`)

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
