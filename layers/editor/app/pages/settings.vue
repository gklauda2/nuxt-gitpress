<script setup lang="ts">
import type { FormError } from '@nuxt/ui'
import type { StoredSettings } from '../composables/useSettingsStore'
import { CONTENT_LANGUAGES, textDirection } from '../../../../languages.mjs'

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
// The texts below run in the direction of their language, not of the interface.
const { defaultLocale } = useNuxtApp().$i18n
const mainDirection = computed(() => textDirection(mainLanguage.value || defaultLocale))
const otherLanguages = computed(() => draft.value.languages.length > 1 ? draft.value.languages.slice(1) : [])
const translationTabs = computed(() => otherLanguages.value.map(code => ({ value: code, label: languageName(code) })))
// The tab in front; if its language is taken out of the blog, the first one.
const chosenTab = ref('')
const translationTab = computed({
  get: () => otherLanguages.value.includes(chosenTab.value) ? chosenTab.value : otherLanguages.value[0] ?? '',
  set: (code: string) => {
    chosenTab.value = code
  }
})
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
            :dir="mainDirection"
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
            :dir="mainDirection"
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
            dir="ltr"
            type="url"
            placeholder="https://example.org"
            spellcheck="false"
            class="w-full"
          />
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
          name="shareImage"
          :label="t('editor.settings.fields.shareImage')"
          :help="t('editor.settings.fields.shareImageHelp')"
        >
          <MediaField v-model="draft.shareImage" />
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
            :dir="mainDirection"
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

        <div v-if="translationTabs.length">
          <h3
            id="settings-translations"
            class="mb-2 text-sm font-semibold text-highlighted"
          >
            {{ t('editor.settings.languages.texts') }}
          </h3>
          <!-- One language at a time, however many the blog has. -->
          <UTabs
            v-model="translationTab"
            :items="translationTabs"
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
                <UFormField :label="t('editor.settings.fields.title')">
                  <UInput
                    v-model="draft.translations[item.value]!.title"
                    :dir="textDirection(item.value)"
                    :placeholder="draft.title"
                    :lang="item.value"
                    class="w-full"
                  />
                </UFormField>
                <UFormField :label="t('editor.settings.fields.tagline')">
                  <UInput
                    v-model="draft.translations[item.value]!.tagline"
                    :dir="textDirection(item.value)"
                    :placeholder="draft.tagline"
                    :lang="item.value"
                    class="w-full"
                  />
                </UFormField>
                <UFormField :label="t('editor.settings.fields.footer')">
                  <UInput
                    v-model="draft.translations[item.value]!.footer"
                    :dir="textDirection(item.value)"
                    :placeholder="draft.footer"
                    :lang="item.value"
                    class="w-full"
                  />
                </UFormField>
                <UFormField
                  v-for="(entry, index) in draft.menu"
                  :key="index"
                  :label="t('editor.settings.languages.menuLabel', { label: entry.label || entry.to })"
                >
                  <UInput
                    v-model="draft.translations[item.value]!.menu[index]"
                    :dir="textDirection(item.value)"
                    :placeholder="entry.label"
                    :lang="item.value"
                    class="w-full"
                  />
                </UFormField>
              </div>
            </template>
          </UTabs>
        </div>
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
                :dir="mainDirection"
                class="w-full"
              />
            </UFormField>
            <UFormField
              :name="`channels.${index}.icon`"
              :label="t('editor.settings.fields.icon')"
              required
            >
              <!-- The icon as the site will show it, as soon as the name has the right form. -->
              <div dir="ltr">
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
              </div>
            </UFormField>
            <UFormField
              :name="`channels.${index}.to`"
              :label="t('editor.settings.fields.target')"
              required
            >
              <UInput
                v-model="row.to"
                dir="ltr"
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

    <BackupSection />
    <ImportSection />
  </AdminPanel>
</template>
