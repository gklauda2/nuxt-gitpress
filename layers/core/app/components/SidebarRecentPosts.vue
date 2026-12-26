<script setup lang="ts">
const { blog } = useAppConfig()
// The box is on every page: it loads only the links it shows.
const RECENT_POSTS = 5

const posts = await useRecentPosts(RECENT_POSTS)
</script>

<template>
  <ul :class="blog.ui.links.posts">
    <li
      v-for="post in posts"
      :key="post.postId"
    >
      <NuxtLink
        :to="postPath(post)"
        :class="blog.ui.links.link"
      >{{ post.title }}</NuxtLink>
    </li>
  </ul>
</template>
