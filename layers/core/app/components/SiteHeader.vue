<script setup lang="ts">
// Addresses of the site, in the language of the page.
const inSite = useSitePath()

const settings = await useBlogSettings()
const { blog } = useAppConfig()
const { t } = useI18n()

const items = await useSiteMenu()
</script>

<template>
  <UHeader
    :title="settings.title"
    :to="inSite('/')"
    :mode="blog.menuMode"
    toggle-side="left"
    :toggle="{ label: t('nav.menu'), color: 'neutral', variant: 'link' }"
    :ui="blog.ui.header"
  >
    <!-- Picture or name of the site, above the bar with the menu. -->
    <template #top>
      <NuxtLink
        :to="inSite('/')"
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
        <template v-else>
          <span :class="blog.ui.bannerTitle">{{ settings.title }}</span>
          <!-- Only in a theme that gives the tagline a look. -->
          <span
            v-if="blog.ui.bannerTagline && settings.tagline"
            :class="blog.ui.bannerTagline"
          >{{ settings.tagline }}</span>
        </template>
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
      <MenuLanguages />
    </template>
  </UHeader>
</template>
