<script setup lang="ts">
// The texts of the settings in the other languages of the blog, one language
// at a time, however many there are. The fields come from the slot.
const props = defineProps<{ draft: SettingsDraft }>()

defineSlots<{
  default: (props: { code: string, texts: SettingsTranslation }) => unknown
}>()

const { t } = useI18n()
const languageName = useLanguageName()

const tabs = computed(() => props.draft.languages.slice(1).map(code => ({ value: code, label: languageName(code) })))
// The tab in front; if its language is taken out of the blog, the first one.
const chosen = ref('')
const tab = computed({
  get: () => tabs.value.some(({ value }) => value === chosen.value) ? chosen.value : tabs.value[0]?.value ?? '',
  set: (code: string) => {
    chosen.value = code
  }
})
</script>

<template>
  <section
    v-if="tabs.length"
    class="mt-4"
    aria-labelledby="settings-translations"
  >
    <h2
      id="settings-translations"
      class="mb-2 text-base font-semibold text-highlighted"
    >
      {{ t('editor.settings.languages.texts') }}
    </h2>
    <UTabs
      v-model="tab"
      :items="tabs"
      color="neutral"
      variant="link"
      aria-labelledby="settings-translations"
      :ui="{ list: 'overflow-x-auto', trigger: 'shrink-0' }"
    >
      <template #content="{ item }">
        <div
          v-if="draft.translations[item.value]"
          class="grid gap-4 pt-2"
        >
          <slot
            :code="item.value"
            :texts="draft.translations[item.value]!"
          />
        </div>
      </template>
    </UTabs>
  </section>
</template>
