<script setup lang="ts">
import { hasPublicTexts } from '../../../../languages.mjs'
import { LANGUAGE_NAMES } from '../../../../languageNames.mjs'

// The window a language of the blog is picked in, by typing its name in the
// language of the interface or in its own, or its code. The list is long, so
// it is only seen here, never beside the languages the blog has.
const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  title: string
  // Languages that are not offered, because the blog has them.
  taken: string[]
}>()

const emit = defineEmits<{
  pick: [code: string]
}>()

const { t } = useI18n()
const languageName = useLanguageName()

const languages = computed(() => Object.entries(LANGUAGE_NAMES)
  .filter(([code]) => !props.taken.includes(code))
  .map(([code, own]) => ({ code, own, label: languageName(code), onSelect: () => pick(code) }))
  .sort((a, b) => a.label.localeCompare(b.label)))

// The second group has a heading that says what is missing there.
const groups = computed(() => [
  { id: 'translated', items: languages.value.filter(({ code }) => hasPublicTexts(code)) },
  { id: 'english', label: t('editor.settings.languages.englishTexts'), items: languages.value.filter(({ code }) => !hasPublicTexts(code)) }
])

const fuse = {
  // Everything that matches, and accents do not matter: `turkce` finds `Türkçe`.
  fuseOptions: { keys: ['label', 'own', 'code'], threshold: 0.2, ignoreDiacritics: true },
  resultLimit: 1000
}

function pick(code: string) {
  open.value = false
  emit('pick', code)
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="title"
    :ui="{ body: 'p-0 sm:p-0' }"
  >
    <template #body>
      <UCommandPalette
        :groups="groups"
        :fuse="fuse"
        :placeholder="t('editor.settings.languages.search')"
        class="h-96"
      >
        <template #item-label="{ item }">
          <span class="text-highlighted">{{ item.label }}</span>
          <span
            v-if="item.own !== item.label"
            class="ms-2 inline-block text-muted"
          ><bdi :lang="item.code">{{ item.own }}</bdi></span>
        </template>
        <template #empty>
          {{ t('editor.settings.languages.noMatch') }}
        </template>
      </UCommandPalette>
    </template>
  </UModal>
</template>
