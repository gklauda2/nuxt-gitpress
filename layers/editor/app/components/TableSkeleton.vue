<script setup lang="ts">
// Grey rows in place of a table that is still loading (slot `loading` of
// UTable): they show at once what is about to appear, and where.
withDefaults(defineProps<{
  // What is loading, in words, for screen readers.
  label: string
  rows?: number
}>(), { rows: 10 })

// Titles are not all of the same length.
const WIDTHS = ['w-1/2', 'w-2/3', 'w-2/5', 'w-3/5', 'w-1/3']
</script>

<template>
  <span class="sr-only">{{ label }}</span>
  <!-- Every skeleton of Nuxt UI announces itself: once is enough. -->
  <div
    class="divide-y divide-default"
    aria-hidden="true"
  >
    <div
      v-for="row in rows"
      :key="row"
      class="flex h-15 items-center gap-6 px-4"
    >
      <div class="min-w-0 flex-1">
        <USkeleton
          class="h-4 motion-reduce:animate-none"
          :class="WIDTHS[row % WIDTHS.length]"
        />
      </div>
      <USkeleton class="h-4 motion-reduce:animate-none w-28 shrink-0 max-sm:hidden" />
      <USkeleton class="h-4 motion-reduce:animate-none w-20 shrink-0" />
    </div>
  </div>
</template>
