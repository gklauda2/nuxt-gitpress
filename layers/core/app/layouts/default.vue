<script setup lang="ts">
import { hasFeed } from '#build/blog-feed.mjs'
import { shareSite, shareSiteLarge } from '#build/share-images.mjs'
import type { ViewedImage } from '../utils/imageViewer'

const { t, locale } = useI18n()
const route = useRoute()
const settings = await useBlogSettings()
const { blog } = useAppConfig()
// The layout stays while the visitor moves from one language to another; the
// sidebar reads its boxes for one language and is set up again for the next.
const contentLanguage = useContentLanguage()

// Every public page names its own address, without query and with the
// closing slash, as soon as the settings say where the site is published.
const canonical = computed(() => canonicalUrl(settings.value.url, route.path))
useHead({
  link: () => canonical.value ? [{ rel: 'canonical', key: 'canonical', href: canonical.value }] : []
})
// Readers of feeds find the feed of the blog by this line in the head of any page.
if (hasFeed) {
  useHead({
    link: () => [{ rel: 'alternate', key: 'feed', type: 'application/rss+xml', title: settings.value.title, href: feedPath(contentLanguage.value) }]
  })
}
// What a messenger or a social network shows for a shared link. A post
// replaces title, description and picture with its own. Title, description
// and language are said outright, also for the home page and the lists:
// left to guess, a service takes what it finds first.
useSeoMeta({
  ogTitle: () => settings.value.title,
  ogDescription: () => settings.value.tagline || undefined,
  ogLocale: () => shareLocale(locale.value),
  ogUrl: () => canonical.value,
  ogSiteName: () => settings.value.title,
  ogType: 'website',
  ogImage: () => shareSite ? shareImageUrl(settings.value.url, 'site') : undefined,
  twitterCard: shareSiteLarge ? 'summary_large_image' : 'summary'
})

// A click on an image of a post or a page opens it here.
const viewedImages = ref<ViewedImage[]>([])
const viewedIndex = ref(0)
const viewerOpen = ref(false)
provide(IMAGE_VIEWER, (images, index = 0) => {
  viewedImages.value = Array.isArray(images) ? images : [images]
  viewedIndex.value = index
  viewerOpen.value = true
})
</script>

<template>
  <div :class="blog.ui.layout.root">
    <!-- First stop for the keyboard: past header and menu straight to the text. -->
    <a
      href="#content"
      class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:bg-bar focus:px-3 focus:py-2 focus:text-bar-ink"
    >{{ t('nav.skipToContent') }}</a>

    <div :class="blog.ui.layout.frame">
      <SiteHeader />

      <UPage :ui="blog.ui.page">
        <main
          id="content"
          tabindex="-1"
          class="outline-none"
        >
          <slot />
        </main>

        <template #right>
          <SidebarColumn :key="contentLanguage" />
        </template>
      </UPage>

      <SiteFooter />
    </div>

    <!-- The search window; the buttons in the sidebar and the menu open it, and the shortcut. -->
    <SiteSearch :key="`search-${contentLanguage}`" />

    <ClientOnly v-if="isMultilingual">
      <LanguageOffer />
    </ClientOnly>

    <!-- The layer an image opens in; loaded with the first image asked for. -->
    <LazyImageViewer
      v-if="viewedImages.length"
      v-model:open="viewerOpen"
      v-model:index="viewedIndex"
      :images="viewedImages"
    />
  </div>
</template>
