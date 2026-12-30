<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'
import { hasPublicTexts, isBlogLanguage } from '../../../../languages.mjs'
import { LANGUAGE_NAMES } from '../../../../languageNames.mjs'

// The languages the blog has, one row each: its name, where it lies, and what
// can be done with it. The fields for the texts of a language come from the
// slot and open below its row.
const props = defineProps<{ draft: SettingsDraft }>()

defineSlots<{
  default: (props: { code: string, texts: SettingsTranslation }) => unknown
}>()

const { t } = useI18n()
const { polite: announce } = useAnnouncer()
const languageName = useLanguageName()

// A blog with one language need not name it in its settings; then the
// configuration of the site does.
const { defaultLocale } = useNuxtApp().$i18n
const configured = isBlogLanguage(defaultLocale) ? defaultLocale : defaultLocale.split('-')[0]!
const languages = computed(() => props.draft.languages.length ? props.draft.languages : [configured])
const several = computed(() => languages.value.length > 1)

const rows = computed(() => languages.value.map((code, index) => ({
  code,
  main: index === 0,
  name: languageName(code),
  own: LANGUAGE_NAMES[code] ?? code,
  address: index === 0 ? '/' : `/${code}/`,
  english: !hasPublicTexts(code)
})))

function apply(codes: string[]) {
  // eslint-disable-next-line vue/no-mutating-props -- the draft is the form
  props.draft.languages = codes
}

// What the languages were when the screen opened, to say what a change means.
const before = [...languages.value]
const mainChanged = computed(() => languages.value[0] !== before[0])
const removed = computed(() => before.filter(code => !languages.value.includes(code)))

const list = ref<HTMLElement>()
const addButton = ref<HTMLElement>()

// The one row whose texts are open.
const openTexts = ref('')

const picking = ref<'add' | 'change'>()
const pickerOpen = computed({
  get: () => !!picking.value,
  set: (value) => {
    if (!value) picking.value = undefined
  }
})
const pickerTitle = computed(() => t(picking.value === 'change' ? 'editor.settings.languages.change' : 'editor.settings.languages.add'))

function pick(code: string) {
  const changed = picking.value === 'change'
  if (changed) {
    // Named first, so that its texts are kept under its name.
    apply(languages.value)
    // eslint-disable-next-line vue/no-mutating-props -- the draft is the form
    makeMainLanguage(props.draft, code)
  }
  else {
    apply([...languages.value, code])
  }
  picking.value = undefined
  announce(t(changed ? 'editor.settings.languages.nowMain' : 'editor.settings.languages.added', { language: languageName(code) }))
}

async function makeMain(code: string) {
  if (openTexts.value === code) openTexts.value = ''
  // eslint-disable-next-line vue/no-mutating-props -- the draft is the form
  makeMainLanguage(props.draft, code)
  announce(t('editor.settings.languages.nowMain', { language: languageName(code) }))
  // The row has moved to the top and has no menu there.
  await nextTick()
  list.value?.querySelector<HTMLElement>('li')?.focus()
}

async function remove(code: string) {
  apply(languages.value.filter(other => other !== code))
  announce(t('editor.rowList.removed', { name: languageName(code) }))
  await nextTick()
  addButton.value?.querySelector('button')?.focus()
}

function actions(row: { code: string, main: boolean }): DropdownMenuItem[] {
  if (!several.value) {
    return [{
      label: t('editor.settings.languages.change'),
      icon: 'i-lucide-languages',
      onSelect: () => {
        picking.value = 'change'
      }
    }]
  }
  if (row.main) return []
  return [
    { label: t('editor.settings.languages.makeMain'), icon: 'i-lucide-arrow-up-to-line', onSelect: () => makeMain(row.code) },
    { label: t('editor.rowList.remove'), icon: 'i-lucide-x', color: 'error', onSelect: () => remove(row.code) }
  ]
}
</script>

<template>
  <section aria-labelledby="blog-languages">
    <h2
      id="blog-languages"
      class="mb-2 text-base font-semibold text-highlighted"
    >
      {{ t('editor.settings.languages.languages') }}
    </h2>

    <ul
      ref="list"
      class="mb-3 divide-y divide-default rounded-md border border-default"
    >
      <li
        v-for="row in rows"
        :key="row.code"
        tabindex="-1"
        class="p-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <div class="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1">
          <span class="min-w-0 flex-1">
            <span class="font-medium text-highlighted">{{ row.name }}</span>
            <!-- The gap belongs to the interface, whichever way the name runs. -->
            <span
              v-if="row.own !== row.name"
              class="ms-2 inline-block text-muted"
            ><bdi :lang="row.code">{{ row.own }}</bdi></span>
          </span>
          <UBadge
            v-if="several && row.main"
            color="neutral"
            variant="subtle"
          >
            {{ t('editor.settings.languages.main') }}
          </UBadge>
          <code
            v-if="several"
            dir="ltr"
            class="text-muted"
          >{{ row.address }}</code>
          <UButton
            v-if="!row.main"
            :label="t('editor.settings.languages.editTexts')"
            :aria-label="t('editor.settings.languages.editTextsLabel', { language: row.name })"
            :aria-expanded="openTexts === row.code"
            :aria-controls="openTexts === row.code ? `texts-${row.code}` : undefined"
            :trailing-icon="openTexts === row.code ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
            color="neutral"
            variant="ghost"
            size="sm"
            @click="openTexts = openTexts === row.code ? '' : row.code"
          />
          <UDropdownMenu
            v-if="actions(row).length"
            :items="actions(row)"
            :content="{ align: 'end' }"
          >
            <UButton
              icon="i-lucide-ellipsis"
              color="neutral"
              variant="ghost"
              size="sm"
              :aria-label="t('editor.settings.languages.actions', { language: row.name })"
            />
          </UDropdownMenu>
        </div>
        <p
          v-if="row.english"
          class="mt-1 text-sm text-muted"
        >
          {{ t('editor.settings.languages.englishTexts') }}
        </p>
        <div
          v-if="!row.main && openTexts === row.code && draft.translations[row.code]"
          :id="`texts-${row.code}`"
          class="grid gap-4 pt-3"
        >
          <slot
            :code="row.code"
            :texts="draft.translations[row.code]!"
          />
        </div>
      </li>
    </ul>

    <div ref="addButton">
      <UButton
        icon="i-lucide-plus"
        color="neutral"
        variant="outline"
        size="sm"
        @click="picking = 'add'"
      >
        {{ t('editor.settings.languages.add') }}
      </UButton>
    </div>

    <div class="mt-4 grid gap-3 empty:hidden">
      <!-- Before saving, because no file moves along. -->
      <UAlert
        v-if="mainChanged"
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :title="t('editor.settings.languages.nowMain', { language: rows[0]!.name })"
        :description="t(before.length > 1 || several ? 'editor.settings.languages.mainHelp' : 'editor.settings.languages.changeHelp')"
      />
      <UAlert
        v-if="removed.length && before.length > 1"
        color="info"
        variant="subtle"
        icon="i-lucide-info"
        :title="t('editor.settings.languages.removedHelp')"
      />
    </div>

    <LanguagePicker
      v-model:open="pickerOpen"
      :title="pickerTitle"
      :taken="languages"
      @pick="pick"
    />
  </section>
</template>
