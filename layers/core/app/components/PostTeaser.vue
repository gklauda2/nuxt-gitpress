<script setup lang="ts">
// Addresses of the site, in the language of the page.
const inSite = useSitePath()

import type { PostLink } from '../../shared/utils/postIndex'

// A post without its text: title, date and short description. Used where a
// list comes from the light index (the search results).
defineProps<{
  post: PostLink & { date: string, description?: string }
}>()

const language = useBlogLanguage()
const { blog } = useAppConfig()
</script>

<template>
  <UBlogPost
    :date="post.date"
    :description="post.description"
    :orientation="blog.postOrientation"
    variant="naked"
    :ui="blog.ui.post"
  >
    <template #title>
      <NuxtLink
        :to="inSite(postPath(post))"
        :class="blog.ui.post.titleLink"
      >
        {{ post.title }}
      </NuxtLink>
    </template>

    <template #date>
      {{ formatPostDate(post.date, language) }}
    </template>
  </UBlogPost>
</template>
