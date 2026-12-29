<script setup lang="ts">
import { textDirection } from '../../../../languages.mjs'

// The main menu of the blog, with its labels in every language.
definePageMeta({ layout: 'admin' })

const { t } = useI18n()

const menuName = (row: MenuEntry, index: number) => row.label
  ? t('editor.settings.menu.rowNamed', { position: index + 1, label: row.label })
  : t('editor.settings.menu.row', { position: index + 1 })

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.settings.menu.title') }), robots: 'noindex' })
</script>

<template>
  <SettingsScreen
    v-slot="{ draft, mainDirection }"
    :title="t('editor.settings.menu.title')"
    :fields="['menu']"
  >
    <p class="text-muted">
      {{ t('editor.settings.menu.help') }}
    </p>

    <EditorRowList
      v-model="draft.menu"
      :create="() => ({ label: '', to: '' })"
      :add-label="t('editor.settings.menu.add')"
      :empty-text="t('editor.settings.menu.empty')"
      :row-name="menuName"
    >
      <template #default="{ row, index }">
        <UFormField
          :name="`menu.${index}.label`"
          :label="t('editor.settings.fields.label')"
          required
        >
          <UInput
            v-model="row.label"
            :dir="mainDirection"
            class="w-full"
          />
        </UFormField>
        <UFormField
          :name="`menu.${index}.to`"
          :label="t('editor.settings.fields.target')"
          required
        >
          <UInput
            v-model="row.to"
            dir="ltr"
            placeholder="/about"
            class="w-full"
          />
        </UFormField>
      </template>
    </EditorRowList>

    <TranslationTabs
      v-if="draft.menu.length"
      v-slot="{ code, texts }"
      :draft="draft"
    >
      <UFormField
        v-for="(entry, index) in draft.menu"
        :key="index"
        :label="t('editor.settings.languages.menuLabel', { label: entry.label || entry.to })"
      >
        <UInput
          v-model="texts.menu[index]"
          :dir="textDirection(code)"
          :placeholder="entry.label"
          :lang="code"
          class="w-full"
        />
      </UFormField>
    </TranslationTabs>
  </SettingsScreen>
</template>
