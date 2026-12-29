<script setup lang="ts">
import { textDirection } from '../../../languages.mjs'

const { locale } = useI18n()

// The icon of the site belongs to every page, the editor included.
const settings = await useBlogSettings()

// The components of Nuxt UI follow the language on their own, direction
// included; the page itself has to say it here.
useHead({
  htmlAttrs: { lang: locale, dir: () => textDirection(locale.value) },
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
