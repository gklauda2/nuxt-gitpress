<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { StoredSettings } from '../composables/useSettingsStore'
import { textDirection } from '../../../../languages.mjs'

// One screen of the settings: a form for some fields of `content/settings.yml`,
// which come from the slot. It reads the file anew when it opens, saving
// writes the whole file as one commit, and leaving with unsaved changes asks.
const props = defineProps<{
  title: string
  // The entries of the file this screen edits. A problem in another one is not
  // its business: the field is not here, and saving would not make it worse.
  fields: string[]
}>()

defineSlots<{
  default: (props: { draft: SettingsDraft, dirty: boolean, mainDirection: 'ltr' | 'rtl' }) => unknown
}>()

const { t } = useI18n()

const store = useSettingsStore()
const { data: loaded, error: loadError } = await useAsyncData(`admin-settings-${props.fields[0]}`, () => store.loadSettings())

if (loadError.value || !loaded.value) {
  throw createError({ statusCode: 502, statusMessage: t('editor.settings.notLoadable'), message: loadError.value?.message, fatal: true })
}

const draft = ref<SettingsDraft>(loaded.value.draft)

// The texts of the blog run in the direction of their language, not of the interface.
const { defaultLocale } = useNuxtApp().$i18n
const mainDirection = computed(() => textDirection(draft.value.languages[0] || defaultLocale))

// The labels of the other languages are kept by position: they go along when
// an entry of the menu is moved or removed.
watch(() => [...draft.value.menu], (rows, before) => {
  if (rows.length === before.length && rows.every((row, at) => row === before[at])) return
  const places = rows.map(row => before.indexOf(row))
  for (const texts of Object.values(draft.value.translations)) {
    const { menu, menuTo } = texts
    texts.menu = places.map(at => menu[at] ?? '')
    texts.menuTo = places.map(at => menuTo?.[at] ?? '')
  }
}, { flush: 'sync' })

// A language that was just added starts with empty texts.
watch(() => draft.value.languages.slice(1), (codes) => {
  for (const code of codes) draft.value.translations[code] ??= emptySettingsTranslation(draft.value.menu)
}, { immediate: true, flush: 'sync' })

// The version of the file the form is based on.
const stored = ref<StoredSettings>(loaded.value.stored)

function problemText(problem: SettingsProblem): string {
  if (problem.kind === 'postsPerPage') return t('editor.settings.problems.postsPerPage')
  if (problem.kind === 'icon') return t('editor.settings.problems.icon')
  if (problem.kind === 'url') return t('editor.settings.problems.url')
  return t('editor.settings.problems.required')
}

// The same rules decide whether Save is possible and which fields show a message.
const problems = computed(() => settingsProblems(draft.value).filter(({ field }) => props.fields.includes(field.split('.')[0] ?? '')))
function validate(): FormError[] {
  return problems.value.map(problem => ({ name: problem.field, message: problemText(problem) }))
}

const { dirty, saving, saveHint, saveDisabled, save } = useDraftSession({
  draft,
  canSave: store.canSave,
  problem: () => problems.value.length ? t('editor.settings.problems.summary', { count: problems.value.length }, problems.value.length) : undefined,
  async save(snapshot) {
    stored.value = await store.saveSettings(snapshot, stored.value)
  }
})

// A file that already breaks a rule shows it at once, not only after the
// field was touched: Save is switched off, and the form has to say why.
const form = useTemplateRef('form')
onMounted(() => {
  if (problems.value.length) form.value?.validate({ silent: true })
})
</script>

<template>
  <AdminPanel :title="title">
    <template #title-trailing>
      <span
        v-if="dirty"
        class="shrink-0 font-normal text-muted"
      >· {{ t('editor.post.unsaved') }}</span>
    </template>

    <template #actions>
      <UTooltip :text="saveHint">
        <span>
          <UButton
            icon="i-lucide-save"
            size="sm"
            :loading="saving"
            :disabled="saveDisabled"
            @click="save"
          >
            {{ t('editor.common.save') }}
          </UButton>
        </span>
      </UTooltip>
    </template>

    <ViewOnlyNotice />

    <!-- Enter in a field does what the Save button does. -->
    <UForm
      ref="form"
      :state="draft"
      :validate="validate"
      class="grid max-w-3xl gap-4"
      @submit="save"
    >
      <slot
        :draft="draft"
        :dirty="dirty"
        :main-direction="mainDirection"
      />
    </UForm>
  </AdminPanel>
</template>
