<script setup lang="ts">
// Addresses of the site, in the language of the page.
const inSite = useSitePath()

// The header of this theme: one bar with the icon and the name of the site
// on the left, the menu and the channels of the site on the right, and the
// header image below it where the site has one. The core puts picture or name above a bar that holds only the
// menu.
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
    toggle-side="right"
    :toggle="{ label: t('nav.menu'), color: 'neutral', variant: 'link' }"
    :ui="blog.ui.header"
  >
    <template #title>
      <SiteTitle />
    </template>

    <UNavigationMenu
      :items="items"
      variant="link"
      color="neutral"
      :aria-label="t('nav.label')"
      :ui="blog.ui.menu"
    />

    <!-- The channels of the site (`channels:` in the settings) as icons at the
         end of the bar; a narrow screen has them in the panel of the menu. -->
    <template
      v-if="settings.channels.length"
      #right
    >
      <div class="hidden md:block">
        <ChannelLinks :channels="settings.channels" />
      </div>
    </template>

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
      <ChannelLinks
        v-if="settings.channels.length"
        :channels="settings.channels"
        class="mt-6"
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
