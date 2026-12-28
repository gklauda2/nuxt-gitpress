<script setup lang="ts">
import type { StoredSettings } from '../composables/useSettingsStore'

// The look of the blog: the themes it can be built with, each with its
// picture. The choice is the entry `theme` of `content/settings.yml`; saving
// writes that file as one commit and leaves the rest of it alone.
definePageMeta({ layout: 'admin' })

const { t } = useI18n()

const store = useSettingsStore()
const { data: loaded, error: loadError } = await useAsyncData('admin-themes', () => store.loadSettings())

if (loadError.value || !loaded.value) {
  throw createError({ statusCode: 502, statusMessage: t('editor.settings.notLoadable'), message: loadError.value?.message, fatal: true })
}

const draft = ref<SettingsDraft>(loaded.value.draft)
// The version of the file the choice is based on.
const stored = ref<StoredSettings>(loaded.value.stored)

// As the build of the administration found them (modules/themes.ts): the
// themes of the software and those of the blog.
const themes = useRuntimeConfig().public.themes as ThemeChoice[]
const base = useRuntimeConfig().app.baseURL.replace(/\/+$/, '')
const items = computed(() => {
  const known = themes.map(theme => ({
    value: theme.name,
    label: theme.name ? theme.label : t('editor.settings.fields.themeOwn'),
    // A file the administration serves itself: under the path it lives at.
    preview: theme.preview ? `${base}${theme.preview}` : ''
  }))
  // A name in the file that no folder answers to stays selectable, so that
  // opening the screen does not change it.
  if (draft.value.theme && !themes.some(theme => theme.name === draft.value.theme)) {
    known.push({ value: draft.value.theme, label: draft.value.theme, preview: '' })
  }
  return known
})
// An empty entry is the blog's own theme, or the default one where it has none.
const chosen = computed({
  get: () => draft.value.theme || (themes.some(theme => !theme.name) ? '' : useRuntimeConfig().public.defaultTheme),
  set: (name: string) => { draft.value.theme = name }
})

// Another look changes the whole blog: here one waits for it.
const publishDialog = usePublishDialog()
const { dirty, saving, saveHint, saveDisabled, save } = useDraftSession({
  draft,
  canSave: store.canSave,
  problem: () => undefined,
  async save(snapshot) {
    stored.value = await store.saveSettings(snapshot, stored.value)
    publishDialog.value = 'look'
  }
})

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.common.themes') }), robots: 'noindex' })
</script>

<template>
  <AdminPanel :title="t('editor.common.themes')">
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

    <p class="mb-4 max-w-3xl text-sm text-muted">
      {{ t('editor.settings.fields.themeHelp') }}
    </p>

    <URadioGroup
      v-model="chosen"
      :items="items"
      :legend="t('editor.common.themes')"
      variant="card"
      orientation="horizontal"
      :ui="{ legend: 'sr-only', fieldset: 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3', item: 'items-start', wrapper: 'min-w-0', label: 'block' }"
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
  </AdminPanel>
</template>
