<script setup lang="ts">
// What every version of the software brought, up to the one that runs here:
// the text comes out of the installed package while the administration is
// built.
import changelog from '../../../../CHANGELOG.md?raw'

definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const versions = changelogVersions(changelog)

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.changelog.title') }), robots: 'noindex' })
</script>

<template>
  <AdminPanel :title="t('editor.changelog.title')">
    <div class="max-w-3xl">
      <p class="text-muted">
        {{ t('editor.changelog.help') }}
      </p>
      <ChangelogList
        :versions="versions"
        class="mt-8"
      />
    </div>
  </AdminPanel>
</template>
