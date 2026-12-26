<script setup lang="ts">
import type { PermalinkParts } from '../../shared/utils/permalinks'

// The route of the posts. It is not found by its file name like the pages
// under `pages/`: its address comes from the pattern in the settings of the
// blog (`modules/permalinks.ts`).
const route = useRoute()

const parts: PermalinkParts = {}
for (const token of PERMALINK_TOKENS) {
  const value = route.params[token]
  if (typeof value === 'string') parts[token] = value
}
</script>

<template>
  <PostEntry :parts="parts" />
</template>
