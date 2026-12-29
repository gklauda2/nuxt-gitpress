<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const store = useSettingsStore()
const { data, status, error, refresh } = useLazyAsyncData('admin-themes', () => store.loadSettings())

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.common.themes') }), robots: 'noindex' })
</script>

<template>
  <LoadedScreen
    v-slot="{ loaded }"
    :title="t('editor.common.themes')"
    :data="data"
    :status="status"
    :error="error"
    :failed="t('editor.settings.notLoadable')"
    :retry="refresh"
  >
    <ThemesScreen :loaded="loaded" />
  </LoadedScreen>
</template>
