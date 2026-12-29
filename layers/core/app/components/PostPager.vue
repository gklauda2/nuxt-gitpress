<script setup lang="ts">
// Addresses of the site, in the language of the page.
const inSite = useSitePath()

const { blog } = useAppConfig()
import type { PostLink } from '../../shared/utils/postIndex'

// Only title and address of the neighbours: the page of a post does not load
// the posts around it.
defineProps<{
  older?: PostLink
  newer?: PostLink
}>()
</script>

<template>
  <nav
    :class="blog.ui.pager.root"
    :aria-label="$t('pager.label')"
  >
    <NuxtLink
      v-if="older"
      :to="inSite(postPath(older))"
      :class="blog.ui.pager.older"
    >« <span style="unicode-bidi: isolate">{{ older.title }}</span></NuxtLink>
    <NuxtLink
      v-if="newer"
      :to="inSite(postPath(newer))"
      :class="blog.ui.pager.newer"
    ><span style="unicode-bidi: isolate">{{ newer.title }}</span> »</NuxtLink>
  </nav>
</template>
