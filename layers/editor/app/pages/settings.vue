<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { StoredSettings } from '../composables/useSettingsStore'
import { CONTENT_LANGUAGES } from '../../../../languages.mjs'

// The settings of the blog: a form for `content/settings.yml`. Saving writes
// the whole file as one commit.
definePageMeta({ layout: 'admin' })

const { t } = useI18n()

const store = useSettingsStore()
const { data: loaded, error: loadError } = await useAsyncData('admin-settings', () => store.loadSettings())

if (loadError.value || !loaded.value) {
  throw createError({ statusCode: 502, statusMessage: t('editor.settings.notLoadable'), message: loadError.value?.message, fatal: true })
}

const draft = ref<SettingsDraft>(loaded.value.draft)

// The looks the blog can be built with, as the build of the administration
// found them (modules/themes.ts): those of the software and those of the blog.
const themes = useRuntimeConfig().public.themes as ThemeChoice[]
const themeItems = computed(() => {
  const known = themes.map(theme => ({
    value: theme.name,
    label: theme.name ? theme.label : t('editor.settings.fields.themeOwn'),
    // A file the administration serves itself: under the path it lives at.
    preview: theme.preview ? `${useRuntimeConfig().app.baseURL.replace(/\/+$/, '')}${theme.preview}` : ''
  }))
  // A name in the file that no folder answers to stays selectable, so that
  // opening the form does not change it.
  if (draft.value.theme && !themes.some(theme => theme.name === draft.value.theme)) {
    known.push({ value: draft.value.theme, label: draft.value.theme, preview: '' })
  }
  return known
})
// An empty entry is the blog's own theme, or the default one where it has none.
const chosenTheme = computed({
  get: () => draft.value.theme || (themes.some(theme => !theme.name) ? '' : 'default'),
  set: (name: string) => { draft.value.theme = name }
})
// The languages a blog can be written in, by their names in the language of
// the interface.
const languageNames = computed(() => new Intl.DisplayNames([useInterfaceLanguage().value], { type: 'language' }))
const languageName = (code: string) => {
  const name = languageNames.value.of(code) ?? code
  return name.charAt(0).toUpperCase() + name.slice(1)
}
const languageItems = computed(() => CONTENT_LANGUAGES.map(code => ({ value: code, label: languageName(code) })).sort((a, b) => a.label.localeCompare(b.label)))
// The chosen languages keep their order: the first one is the main language.
const chosenLanguages = computed({
  get: () => draft.value.languages,
  set: (codes: string[]) => {
    const kept = draft.value.languages.filter(code => codes.includes(code))
    draft.value.languages = [...kept, ...codes.filter(code => !kept.includes(code))]
  }
})
const mainLanguage = computed({
  get: () => draft.value.languages[0] ?? '',
  set: (code: string) => {
    draft.value.languages = [code, ...draft.value.languages.filter(other => other !== code)]
  }
})
const otherLanguages = computed(() => draft.value.languages.length > 1 ? draft.value.languages.slice(1) : [])
// Every other language has its texts, with one label per entry of the menu.
watchEffect(() => {
  const menu = draft.value.menu
  for (const code of otherLanguages.value) {
    const texts = draft.value.translations[code] ??= emptySettingsTranslation(menu)
    while (texts.menu.length < menu.length) texts.menu.push('')
    if (texts.menu.length > menu.length) texts.menu.length = menu.length
    texts.menuTo ??= []
    while (texts.menuTo.length < menu.length) texts.menuTo.push('')
    if (texts.menuTo.length > menu.length) texts.menuTo.length = menu.length
  }
})
// The languages the administration was built with: a change shows after the next build.
const languagesChanged = computed(() => JSON.stringify(draft.value.languages) !== JSON.stringify(blogLanguages))

// The version of the file the form is based on.
const stored = ref<StoredSettings>(loaded.value.stored)

function problemText(problem: SettingsProblem): string {
  if (problem.kind === 'postsPerPage') return t('editor.settings.problems.postsPerPage')
  if (problem.kind === 'icon') return t('editor.settings.problems.icon')
  if (problem.kind === 'url') return t('editor.settings.problems.url')
  return t('editor.settings.problems.required')
}

// The same rules decide whether Save is possible and which fields show a message.
const problems = computed(() => settingsProblems(draft.value))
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

const menuName = (row: MenuEntry, index: number) => row.label
  ? t('editor.settings.menu.rowNamed', { position: index + 1, label: row.label })
  : t('editor.settings.menu.row', { position: index + 1 })
const channelName = (row: ChannelEntry, index: number) => row.label
  ? t('editor.settings.channels.rowNamed', { position: index + 1, label: row.label })
  : t('editor.settings.channels.row', { position: index + 1 })

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.common.settings') }), robots: 'noindex' })
</script>

<template>
  <AdminPanel :title="t('editor.common.settings')">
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
      class="grid max-w-3xl gap-8"
      @submit="save"
    >
      <section
        class="grid gap-4"
        aria-labelledby="settings-general"
      >
        <h2
          id="settings-general"
          class="text-base font-semibold text-highlighted"
        >
          {{ t('editor.settings.general') }}
        </h2>

        <UFormField
          name="title"
          :label="t('editor.settings.fields.title')"
          required
        >
          <UInput
            v-model="draft.title"
            class="w-full"
          />
        </UFormField>

        <UFormField
          name="tagline"
          :label="t('editor.settings.fields.tagline')"
          :help="t('editor.settings.fields.taglineHelp')"
        >
          <UInput
            v-model="draft.tagline"
            class="w-full"
          />
        </UFormField>

        <UFormField
          name="url"
          :label="t('editor.settings.fields.url')"
          :help="t('editor.settings.fields.urlHelp')"
        >
          <UInput
            v-model="draft.url"
            type="url"
            placeholder="https://example.org"
            spellcheck="false"
            class="w-full"
          />
        </UFormField>

        <UFormField
          v-if="themeItems.length > 1"
          name="theme"
          :label="t('editor.settings.fields.theme')"
          :help="t('editor.settings.fields.themeHelp')"
        >
          <URadioGroup
            v-model="chosenTheme"
            :items="themeItems"
            variant="card"
            orientation="horizontal"
            :ui="{ fieldset: 'grid grid-cols-2 gap-3', item: 'items-start', wrapper: 'min-w-0', label: 'block' }"
          >
            <template #label="{ item }">
              <img
                v-if="item.preview"
                :src="item.preview"
                alt=""
                width="480"
                height="360"
                loading="lazy"
                class="mb-2 block aspect-[4/3] w-full rounded-sm border border-default object-cover object-top"
              >
              <span
                v-else
                class="mb-2 flex aspect-[4/3] w-full items-center justify-center rounded-sm border border-default bg-elevated text-muted"
                aria-hidden="true"
              >
                <UIcon
                  name="i-lucide-image-off"
                  class="size-6"
                />
              </span>
              <span class="block truncate">{{ item.label }}</span>
            </template>
          </URadioGroup>
        </UFormField>

        <UFormField
          name="headerImage"
          :label="t('editor.settings.fields.headerImage')"
        >
          <MediaField v-model="draft.headerImage" />
        </UFormField>

        <UFormField
          name="icon"
          :label="t('editor.settings.fields.siteIcon')"
          :help="t('editor.settings.fields.siteIconHelp')"
        >
          <MediaField v-model="draft.icon" />
        </UFormField>

        <UFormField
          name="postsPerPage"
          :label="t('editor.settings.fields.postsPerPage')"
          :help="t('editor.settings.fields.postsPerPageHelp')"
          required
        >
          <UInputNumber
            v-model="draft.postsPerPage"
            :min="1"
            :step="1"
            class="w-32"
          />
        </UFormField>

        <UFormField
          name="footer"
          :label="t('editor.settings.fields.footer')"
          :help="t('editor.settings.fields.footerHelp')"
        >
          <UInput
            v-model="draft.footer"
            class="w-full"
          />
        </UFormField>
      </section>

      <section
        class="grid gap-3"
        aria-labelledby="settings-menu"
      >
        <h2
          id="settings-menu"
          class="text-base font-semibold text-highlighted"
        >
          {{ t('editor.settings.menu.title') }}
        </h2>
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
                placeholder="/about"
                class="w-full"
              />
            </UFormField>
          </template>
        </EditorRowList>
      </section>

      <section
        class="grid gap-4"
        aria-labelledby="settings-languages"
      >
        <h2
          id="settings-languages"
          class="text-base font-semibold text-highlighted"
        >
          {{ t('editor.settings.languages.title') }}
        </h2>
        <p class="text-sm text-muted">
          {{ t('editor.settings.languages.help') }}
        </p>

        <UFormField
          name="languages"
          :label="t('editor.settings.languages.languages')"
          :help="draft.languages.length === 1 ? t('editor.settings.languages.needTwo') : undefined"
        >
          <USelectMenu
            v-model="chosenLanguages"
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
            v-model="mainLanguage"
            :items="draft.languages.map(code => ({ value: code, label: languageName(code) }))"
            class="w-full"
          />
        </UFormField>

        <UAlert
          v-if="languagesChanged && !dirty"
          color="info"
          variant="subtle"
          icon="i-lucide-info"
          :title="t('editor.settings.languages.afterBuild')"
        />

        <fieldset
          v-for="code in otherLanguages"
          :key="code"
          class="grid gap-4 rounded-md border border-default p-4"
        >
          <legend class="px-1 text-sm font-semibold text-highlighted">
            {{ t('editor.settings.languages.textsIn', { language: languageName(code) }) }}
          </legend>
          <template v-if="draft.translations[code]">
            <UFormField :label="t('editor.settings.fields.title')">
              <UInput
                v-model="draft.translations[code].title"
                :placeholder="draft.title"
                :lang="code"
                class="w-full"
              />
            </UFormField>
            <UFormField :label="t('editor.settings.fields.tagline')">
              <UInput
                v-model="draft.translations[code].tagline"
                :placeholder="draft.tagline"
                :lang="code"
                class="w-full"
              />
            </UFormField>
            <UFormField :label="t('editor.settings.fields.footer')">
              <UInput
                v-model="draft.translations[code].footer"
                :placeholder="draft.footer"
                :lang="code"
                class="w-full"
              />
            </UFormField>
            <UFormField
              v-for="(entry, index) in draft.menu"
              :key="index"
              :label="t('editor.settings.languages.menuLabel', { label: entry.label || entry.to })"
            >
              <UInput
                v-model="draft.translations[code].menu[index]"
                :placeholder="entry.label"
                :lang="code"
                class="w-full"
              />
            </UFormField>
          </template>
        </fieldset>
      </section>

      <section
        class="grid gap-3"
        aria-labelledby="settings-channels"
      >
        <h2
          id="settings-channels"
          class="text-base font-semibold text-highlighted"
        >
          {{ t('editor.settings.channels.title') }}
        </h2>
        <p class="text-muted">
          {{ t('editor.settings.channels.help') }}
        </p>

        <EditorRowList
          v-model="draft.channels"
          :create="() => ({ label: '', icon: '', to: '' })"
          :add-label="t('editor.settings.channels.add')"
          :empty-text="t('editor.settings.channels.empty')"
          :row-name="channelName"
        >
          <template #default="{ row, index }">
            <UFormField
              :name="`channels.${index}.label`"
              :label="t('editor.settings.fields.label')"
              required
            >
              <UInput
                v-model="row.label"
                class="w-full"
              />
            </UFormField>
            <UFormField
              :name="`channels.${index}.icon`"
              :label="t('editor.settings.fields.icon')"
              required
            >
              <!-- The icon as the site will show it, as soon as the name has the right form. -->
              <UInput
                v-model="row.icon"
                placeholder="i-simple-icons-mastodon"
                spellcheck="false"
                class="w-full"
              >
                <template #leading>
                  <UIcon
                    :name="ICON_NAME_PATTERN.test(row.icon) ? row.icon : 'i-lucide-circle-dashed'"
                    class="size-4"
                    aria-hidden="true"
                  />
                </template>
              </UInput>
            </UFormField>
            <UFormField
              :name="`channels.${index}.to`"
              :label="t('editor.settings.fields.target')"
              required
            >
              <UInput
                v-model="row.to"
                type="url"
                placeholder="https://"
                class="w-full"
              />
            </UFormField>
          </template>
        </EditorRowList>
        <p class="text-muted">
          {{ t('editor.settings.channels.iconHelp') }}
        </p>
      </section>
    </UForm>
  </AdminPanel>
</template>
