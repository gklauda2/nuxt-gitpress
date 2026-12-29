<script setup lang="ts">
import { CONTENT_LANGUAGES, textDirection } from '../../../../../languages.mjs'

// The languages the blog is written in, and its name and footer in each.
definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const languageName = useLanguageName()
const languageItems = computed(() => CONTENT_LANGUAGES.map(code => ({ value: code, label: languageName(code) })).sort((a, b) => a.label.localeCompare(b.label)))

// The chosen languages keep their order: the first one is the main language.
function choose(draft: SettingsDraft, codes: string[]) {
  const kept = draft.languages.filter(code => codes.includes(code))
  draft.languages = [...kept, ...codes.filter(code => !kept.includes(code))]
}
function makeMain(draft: SettingsDraft, code: string) {
  draft.languages = [code, ...draft.languages.filter(other => other !== code)]
}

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

    <UFormField
      name="languages"
      :label="t('editor.settings.languages.languages')"
      :help="draft.languages.length === 1 ? t('editor.settings.languages.needTwo') : undefined"
    >
      <USelectMenu
        :model-value="draft.languages"
        @update:model-value="choose(draft, $event)"
        :items="languageItems"
        value-key="value"
        multiple
        :placeholder="t('editor.settings.languages.none')"
        class="w-full"
      />
    </UFormField>

    <UFormField
      v-if="draft.languages.length > 1"
      name="language"
      :label="t('editor.settings.languages.main')"
      :help="t('editor.settings.languages.mainHelp')"
    >
      <USelect
        :model-value="draft.languages[0]"
        @update:model-value="makeMain(draft, $event)"
        :items="draft.languages.map(code => ({ value: code, label: languageName(code) }))"
        class="w-full"
      />
    </UFormField>

    <UAlert
      v-if="!dirty && draft.languages.join() !== blogLanguages.join()"
      color="info"
      variant="subtle"
      icon="i-lucide-info"
      :title="t('editor.settings.languages.afterBuild')"
    />

    <TranslationTabs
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
    </TranslationTabs>
  </SettingsScreen>
</template>
