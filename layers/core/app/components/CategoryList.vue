<script setup lang="ts">
// Addresses of the site, in the language of the page.
const inSite = useSitePath()

const { blog } = useAppConfig()
import type { CategoryNode } from '../../shared/utils/categoryTree'

// The categories as nested lists: a category, below it the ones that belong
// to it. Renders itself for every level.
defineProps<{
  nodes: CategoryNode[]
  nested?: boolean
}>()
</script>

<template>
  <ul
    :class="[blog.ui.links.categories, nested && blog.ui.links.nested]"
  >
    <li
      v-for="node in nodes"
      :key="node.name"
    >
      <NuxtLink
        :to="inSite(termPath('category', node.name))"
        :class="blog.ui.links.link"
      ><bdi>{{ node.name }}</bdi></NuxtLink>
      <span :class="blog.ui.links.count"> ({{ node.count }})</span>
      <CategoryList
        v-if="node.children.length"
        :nodes="node.children"
        nested
      />
    </li>
  </ul>
</template>
