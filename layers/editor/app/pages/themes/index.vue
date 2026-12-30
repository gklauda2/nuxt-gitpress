<script setup lang="ts">
definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const store = useSettingsStore()
const { newThemes } = useThemeStore()
const { data, status, error, refresh } = useLazyAsyncData('admin-themes', async () => {
  const [settings, added] = await Promise.all([store.loadSettings(), newThemes()])
  return { settings, added }
})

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
    <ThemesScreen
      :loaded="loaded.settings"
      :added="loaded.added"
    />
  </LoadedScreen>
</template>
