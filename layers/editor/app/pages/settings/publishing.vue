<script setup lang="ts">
import type { PublishRights } from '../../../shared/utils/publishRights'

definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const base = useRuntimeConfig().app.baseURL

const { data, status, error, refresh } = useLazyAsyncData('admin-publishing', () => $fetch<PublishRights>(`${base}api/publishing`))

// Where the host makes no difference there is nothing to decide.
const { demo } = useEditorSession()
watch(data, async (rights) => {
  if (demo || (rights && !rights.limited)) await navigateTo('/settings', { replace: true })
}, { immediate: true })

const title = computed(() => `${t('editor.common.settings')} › ${t('editor.publishing.title')}`)
useSeoMeta({ title: () => t('editor.pageTitle', { title: title.value }), robots: 'noindex' })
</script>

<template>
  <LoadedScreen
    v-slot="{ loaded }"
    :title="title"
    :data="data"
    :status="status"
    :error="error"
    :failed="t('editor.settings.notLoadable')"
    :retry="refresh"
  >
    <PublishingScreen
      :title="title"
      :loaded="loaded"
    />
  </LoadedScreen>
</template>
