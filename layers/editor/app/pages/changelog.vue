<script setup lang="ts">
// What every version of the software brought, up to the one that runs here:
// the text comes out of the installed package while the administration is
// built. The notes are written in English: they say so to screen readers, and
// run from left to right in every language of the interface.
import changelog from '../../../../CHANGELOG.md?raw'

definePageMeta({ layout: 'admin' })

const { t, locale } = useI18n()
const versions = changelogVersions(changelog)
const dateOf = (date: string) => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date))

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.changelog.title') }), robots: 'noindex' })
</script>

<template>
  <AdminPanel :title="t('editor.changelog.title')">
    <div class="max-w-3xl">
      <p class="text-muted">
        {{ t('editor.changelog.help') }}
      </p>
      <section
        v-for="entry in versions"
        :key="entry.version"
        :aria-labelledby="`version-${entry.version}`"
        class="mt-8"
      >
        <div class="flex flex-wrap items-baseline gap-x-3">
          <h2
            :id="`version-${entry.version}`"
            class="text-lg font-semibold text-highlighted tabular-nums"
          >
            {{ entry.version }}
          </h2>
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
  </AdminPanel>
</template>
