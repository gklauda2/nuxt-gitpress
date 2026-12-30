<script setup lang="ts">
// Addresses of the site, in the language of the page.
const inSite = useSitePath()

import type { PermalinkParts } from '../../shared/utils/permalinks'
import { sharePosts } from '#build/share-images.mjs'

// The single view of a post, for whatever route led to it.
const props = defineProps<{
  // What the route took out of the address.
  parts: PermalinkParts
}>()

const { t } = useI18n()
const settings = await useBlogSettings()
const data = await usePostPage(props.parts)

if (!data.value) {
  throw createError({ statusCode: 404, statusMessage: t('error.postNotFound'), fatal: true })
}

// Where the number is part of the address, the rest of it is free, and the
// same post answers under many addresses. Its canonical address is the one
// its links use.
const canonical = computed(() => data.value ? canonicalUrl(settings.value.url, inSite(postPath(data.value.post))) : undefined)
useHead({
  link: () => canonical.value ? [{ rel: 'canonical', key: 'canonical', href: canonical.value }] : []
})

useMarkdownPage(() => inSite(data.value ? postPath(data.value.post) : '/'))

useTranslations(() => data.value?.translations ?? {}, () => data.value ? postPath(data.value.post) : '/')

useSeoMeta({
  title: () => `${data.value?.post.title} – ${settings.value.title}`,
  description: () => data.value?.post.description,
  ogUrl: () => canonical.value,
  ogType: 'article',
  ogTitle: () => data.value?.post.title,
  ogDescription: () => data.value?.post.description,
  // A post without a picture of its own keeps the one of the site.
  ...(data.value && sharePosts.has(data.value.post.postId)
    ? { ogImage: shareImageUrl(settings.value.url, data.value.post.postId), twitterCard: 'summary_large_image' as const }
    : {})
})
</script>

<template>
  <div v-if="data">
    <PostPager
      :older="data.older"
      :newer="data.newer"
    />
    <PostCard
      :post="data.post"
      full
    />
    <TranslationLinks v-if="isMultilingual" />
  </div>
</template>
