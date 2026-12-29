<script setup lang="ts">
// The categories of the blog. Every language has its own; the language is
// part of the address (`?lang=en`).
definePageMeta({ layout: 'admin', key: route => route.fullPath })

const { t } = useI18n()
const { code } = useEditingLanguage()
const store = useCategoryStore()
const { data, status, error, refresh } = useLazyAsyncData(`admin-categories-${code}`, () => store.loadCategories())

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.common.categories') }), robots: 'noindex' })
</script>

<template>
  <LoadedScreen
    :title="t('editor.common.categories')"
    :data="data"
    :status="status"
    :error="error"
    :failed="t('editor.categories.loadFailed')"
    :retry="refresh"
  >
    <template #actions>
      <LanguageTabs />
    </template>
    <template #default="{ loaded }">
      <CategoriesScreen :loaded="loaded" />
    </template>
  </LoadedScreen>
</template>
