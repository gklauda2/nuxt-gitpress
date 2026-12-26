<script setup lang="ts">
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
      :to="postPath(older)"
      :class="blog.ui.pager.older"
    >« {{ older.title }}</NuxtLink>
    <NuxtLink
      v-if="newer"
      :to="postPath(newer)"
      :class="blog.ui.pager.newer"
    >{{ newer.title }} »</NuxtLink>
  </nav>
</template>
