<script setup lang="ts">
// The icon and the name of the site in the bar of the header. A blog that has
// a word mark of its own puts a file of this name into its `app/components`.
const settings = await useBlogSettings()
const { blog } = useAppConfig()
</script>

<template>
  <!-- Decoration: the name beside it says what the icon stands for. -->
  <img
    v-if="settings.icon && blog.ui.bannerIcon"
    :src="settings.icon"
    alt=""
    width="32"
    height="32"
    :class="blog.ui.bannerIcon"
  >
  {{ settings.title }}
</template>
