<script setup lang="ts">
// Where the blog can be found besides: the icons of the box "Channels".
definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const languageName = useLanguageName()

const channelName = (row: ChannelEntry, index: number) => row.label
  ? t('editor.settings.channels.rowNamed', { position: index + 1, label: row.label })
  : t('editor.settings.channels.row', { position: index + 1 })

// One feed per language; the address follows from the language and is not up for change.
const feedAddresses = (draft: SettingsDraft) => {
  const base = siteBase(draft.url) ?? ''
  return [draft.languages[0] ?? '', ...draft.languages.slice(1)].map((code, at) => ({ code, address: `${base}${feedPath(at ? code : '')}` }))
}

const title = computed(() => `${t('editor.common.settings')} › ${t('editor.settings.channels.title')}`)
useSeoMeta({ title: () => t('editor.pageTitle', { title: title.value }), robots: 'noindex' })
</script>

<template>
  <SettingsScreen
    v-slot="{ draft, mainDirection }"
    :title="title"
    :fields="['channels', 'feedIcon']"
  >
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

    <section
      aria-labelledby="feed-title"
      class="space-y-3 border-t border-default pt-6"
    >
      <h2
        id="feed-title"
        class="font-semibold text-highlighted"
      >
        {{ t('editor.settings.channels.feed.title') }}
      </h2>
      <p class="text-muted">
        {{ t('editor.settings.channels.feed.help') }}
      </p>
      <UFormField name="feedIcon">
        <USwitch
          v-model="draft.feedIcon"
          :label="t('editor.settings.channels.feed.icon')"
        />
      </UFormField>
      <UFormField
        v-for="feed in feedAddresses(draft)"
        :key="feed.address"
        :label="draft.languages.length > 1 ? t('editor.settings.channels.feed.addressIn', { language: languageName(feed.code) }) : t('editor.settings.channels.feed.address')"
      >
        <UInput
          :model-value="feed.address"
          dir="ltr"
          readonly
          icon="i-lucide-rss"
          class="w-full"
        />
      </UFormField>
    </section>
  </SettingsScreen>
</template>
