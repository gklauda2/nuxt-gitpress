<script setup lang="ts">
import { textDirection } from '../../../../../languages.mjs'

// The languages the blog is written in, and its name and footer in each.
definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const { defaultLocale } = useNuxtApp().$i18n

// What the administration was built with; a blog with one language has no list.
const built = (blogLanguages.length ? blogLanguages : [defaultLocale]).join()

const title = computed(() => `${t('editor.common.settings')} › ${t('editor.settings.languages.title')}`)
useSeoMeta({ title: () => t('editor.pageTitle', { title: title.value }), robots: 'noindex' })
</script>

<template>
  <SettingsScreen
    v-slot="{ draft, dirty }"
    :title="title"
    :fields="['languages', 'translations']"
  >
    <p class="text-sm text-muted">
      {{ t('editor.settings.languages.help') }}
    </p>

    <UAlert
      v-if="!dirty && draft.languages.length && draft.languages.join() !== built"
      color="info"
      variant="subtle"
      icon="i-lucide-info"
      :title="t('editor.settings.languages.afterBuild')"
    />

    <BlogLanguages
      v-slot="{ code, texts }"
      :draft="draft"
    >
      <UFormField :label="t('editor.settings.fields.title')">
        <UInput
          v-model="texts.title"
          :dir="textDirection(code)"
          :placeholder="draft.title"
          :lang="code"
          class="w-full"
        />
      </UFormField>
      <UFormField :label="t('editor.settings.fields.tagline')">
        <UInput
          v-model="texts.tagline"
          :dir="textDirection(code)"
          :placeholder="draft.tagline"
          :lang="code"
          class="w-full"
        />
      </UFormField>
      <UFormField :label="t('editor.settings.fields.footer')">
        <UInput
          v-model="texts.footer"
          :dir="textDirection(code)"
          :placeholder="draft.footer"
          :lang="code"
          class="w-full"
        />
      </UFormField>
    </BlogLanguages>
  </SettingsScreen>
</template>
