<script setup lang="ts">
// Versions of the software with what each brought. The notes are written in
// English: they say so to screen readers, and run from left to right in
// every language of the interface.
withDefaults(defineProps<{
  versions: ChangelogVersion[]
  // Of the version numbers, one below the title above the list.
  heading?: 'h2' | 'h3'
}>(), { heading: 'h2' })

const { locale } = useI18n()
const dateOf = (date: string) => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date))
const id = useId()
</script>

<template>
  <div class="space-y-8">
    <section
      v-for="entry in versions"
      :key="entry.version"
      :aria-labelledby="`${id}-${entry.version}`"
    >
      <div class="flex flex-wrap items-baseline gap-x-3">
        <component
          :is="heading"
          :id="`${id}-${entry.version}`"
          class="text-lg font-semibold text-highlighted tabular-nums"
        >
          {{ entry.version }}
        </component>
        <time
          v-if="entry.date"
          :datetime="entry.date"
          class="text-muted"
        >{{ dateOf(entry.date) }}</time>
      </div>
      <ul
        lang="en"
        dir="ltr"
        class="mt-2 list-disc space-y-1 ps-5 marker:text-dimmed"
      >
        <li
          v-for="change in entry.changes"
          :key="change"
        >
          {{ change }}
        </li>
      </ul>
    </section>
  </div>
</template>
