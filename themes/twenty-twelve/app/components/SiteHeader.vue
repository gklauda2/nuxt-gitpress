<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

// The header of this theme: the name of the site and its tagline above the
// menu, the header image below it. The core puts the image above the menu
// and shows the name only where there is no image.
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
    <template #top>
      <div :class="blog.ui.banner">
        <NuxtLink
          to="/"
          :class="blog.ui.bannerTitle"
        >
          {{ settings.title }}
        </NuxtLink>
        <span
          v-if="settings.tagline"
          :class="blog.ui.bannerTagline"
        >{{ settings.tagline }}</span>
      </div>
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

    <!-- Decoration: the name of the site stands above as text. -->
    <template
      v-if="settings.headerImage"
      #bottom
    >
      <img
        :src="settings.headerImage"
        alt=""
        :width="settings.headerImageWidth"
        :height="settings.headerImageHeight"
        :class="blog.ui.bannerImage"
      >
    </template>
  </UHeader>
</template>
