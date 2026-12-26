<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const settings = await useBlogSettings()
const { blog } = useAppConfig()
const { t } = useI18n()

const items = computed<NavigationMenuItem[]>(() =>
  (settings.value.menu ?? []).map(item => ({ label: item.label, to: sitePath(item.to), exact: true }))
)
</script>

<template>
  <UHeader
    :title="settings.title"
    to="/"
    :mode="blog.menuMode"
    toggle-side="left"
    :toggle="{ label: t('nav.menu'), color: 'neutral', variant: 'link' }"
    :ui="blog.ui.header"
  >
    <!-- Picture or name of the site, above the bar with the menu. -->
    <template #top>
      <NuxtLink
        to="/"
        :class="blog.ui.banner"
        :aria-label="settings.title"
      >
        <img
          v-if="settings.headerImage"
          :src="settings.headerImage"
          :alt="settings.title"
          :width="settings.headerImageWidth"
          :height="settings.headerImageHeight"
          :class="blog.ui.bannerImage"
        >
        <span
          v-else
          :class="blog.ui.bannerTitle"
        >{{ settings.title }}</span>
      </NuxtLink>
    </template>

    <UNavigationMenu
      :items="items"
      variant="link"
      color="neutral"
      :aria-label="t('nav.label')"
      :ui="blog.ui.menu"
    />

    <template #body>
      <UNavigationMenu
        :items="items"
        orientation="vertical"
        variant="link"
        color="neutral"
        :aria-label="t('nav.label')"
        :ui="blog.ui.menu"
      />
    </template>
  </UHeader>
</template>
