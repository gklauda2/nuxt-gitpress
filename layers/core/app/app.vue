<script setup lang="ts">
import { textDirection } from '../../../languages.mjs'

const { locale } = useI18n()

// The icon of the site belongs to every page, the editor included.
const settings = await useBlogSettings()

// The components of Nuxt UI follow the language on their own, direction
// included; the page itself has to say it here. Left to right goes without
// saying, so that a site can still set a direction of its own.
useHead({
  htmlAttrs: { lang: locale, dir: () => textDirection(locale.value) === 'rtl' ? 'rtl' : undefined },
  link: () => siteIconLinks(settings.value.icon)
})
</script>

<template>
  <UApp>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
