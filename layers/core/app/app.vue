<script setup lang="ts">
import { pageLanguage, textDirection } from '../../../languages.mjs'

const { locale } = useI18n()

// The icon of the site belongs to every page, the editor included.
const settings = await useBlogSettings()

// The page itself has to say its language and direction. Left to right goes without
// saying, so that a site can still set a direction of its own.
useHead({
  htmlAttrs: { lang: () => pageLanguage(locale.value), dir: () => textDirection(locale.value) === 'rtl' ? 'rtl' : undefined },
  link: () => siteIconLinks(settings.value.icon)
})
</script>

<template>
  <!-- Nuxt UI has no texts in every language a blog can have, and without them takes left to right for granted. -->
  <UApp :dir="textDirection(locale)">
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
