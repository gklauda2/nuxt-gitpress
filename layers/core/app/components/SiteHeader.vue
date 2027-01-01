<script setup lang="ts">
// Addresses of the site, in the language of the page.
const inSite = useSitePath()

// Every part a theme can show is here, so that a theme needs classes and no
// header of its own. The banner, the bar and the image below it are children
// of one element: a theme that makes it a column can move them with `order`.
const settings = await useBlogSettings()
const { blog } = useAppConfig()
const { t } = useI18n()

const items = await useSiteMenu()

// The image has three places: in the banner it stands for the name, behind the
// name or below the bar it stands beside it. A theme chooses one of the last two
// by giving it a look.
const imageBelow = computed(() => Boolean(blog.ui.headerImage))
const imageBehind = computed(() => Boolean(blog.ui.bannerBackdrop))
// The channels are in the header only in a theme that gives them a look there.
const channels = computed(() => blog.ui.headerChannels ? settings.value.channels : [])
</script>

<template>
  <UHeader
    :title="settings.title"
    :to="inSite('/')"
    :mode="blog.menuMode"
    :toggle-side="blog.menuSide"
    :toggle="{ label: t('nav.menu'), color: 'neutral', variant: 'link' }"
    :ui="blog.ui.header"
  >
    <!-- The name in the bar, for a theme that has it there. -->
    <template #title>
      <SiteTitle />
    </template>

    <!-- Picture or name of the site, above the bar with the menu. -->
    <template #top>
      <NuxtLink
        :to="inSite('/')"
        :class="blog.ui.banner"
      >
        <!-- Decoration: the name of the site stands on it as text. -->
        <img
          v-if="settings.headerImage && imageBehind"
          :src="settings.headerImage"
          alt=""
          :width="settings.headerImageWidth"
          :height="settings.headerImageHeight"
          :class="blog.ui.bannerBackdrop"
        >
        <img
          v-if="settings.headerImage && !imageBelow && !imageBehind"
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

    <template
      v-if="channels.length"
      #right
    >
      <div :class="blog.ui.headerChannels">
        <ChannelLinks :channels="channels" />
      </div>
    </template>

    <template #body>
      <MenuSearch />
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
        v-if="channels.length"
        :channels="channels"
        class="mt-6"
      />
    </template>

    <!-- Decoration: the name of the site stands above as text. -->
    <template
      v-if="settings.headerImage && imageBelow && !imageBehind"
      #bottom
    >
      <img
        :src="settings.headerImage"
        alt=""
        :width="settings.headerImageWidth"
        :height="settings.headerImageHeight"
        :class="blog.ui.headerImage"
      >
    </template>
  </UHeader>
</template>
