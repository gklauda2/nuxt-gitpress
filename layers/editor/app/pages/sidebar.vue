<script setup lang="ts">
// The boxes of the sidebar. Every language has its own; the language is part
// of the address (`?lang=en`).
definePageMeta({ layout: 'admin', key: route => route.fullPath })

const { t } = useI18n()
const { code } = useEditingLanguage()
const store = useSidebarStore()
const { data, status, error, refresh } = useLazyAsyncData(`admin-sidebar-${code}`, () => store.listBoxes())

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.common.sidebar') }), robots: 'noindex' })
</script>

<template>
  <LoadedScreen
    :title="t('editor.common.sidebar')"
    :data="data"
    :status="status"
    :error="error"
    :failed="t('editor.sidebar.loadFailed')"
    :retry="refresh"
  >
    <template #actions>
      <LanguageTabs />
    </template>
    <template #default="{ loaded }">
      <SidebarScreen :loaded="loaded" />
    </template>
  </LoadedScreen>
</template>
