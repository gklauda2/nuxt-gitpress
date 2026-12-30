<script setup lang="ts">
// What the versions brought that this administration does not have yet, up to
// the newest published one; the notice about it leads here
// (`useSoftwareUpdate`). The installed package cannot know them: the list is
// fetched from the repository of the software when the dialog opens.
const { news, update, check } = useSoftwareUpdate()
const { config } = useEditorSession()
const { t } = useI18n()
const publishDialog = usePublishDialog()

const open = computed({
  get: () => !!news.value,
  set: (value) => {
    if (!value) news.value = undefined
  }
})
// The number stays while the dialog fades out.
const latest = ref('')

const { data: versions, status, execute } = useLazyAsyncData('software-news', async () => {
  const text = await $fetch<string>(String(config.changelog), { responseType: 'text', timeout: 10_000 })
  return newVersions(changelogVersions(text), String(config.softwareVersion), latest.value)
}, { immediate: false, default: () => [] })

watch(news, (version, before) => {
  if (!version) {
    // The notice comes back, unless the update is on its way.
    if (before) void check()
    return
  }
  latest.value = version
  void execute()
}, { immediate: true })

const updating = ref(false)
async function start() {
  updating.value = true
  await update(latest.value)
  updating.value = false
  open.value = false
}

// The notice that opened the dialog is gone. After an update the next dialog
// is there already and has the focus.
function giveFocusBack(event: Event) {
  event.preventDefault()
  if (!publishDialog.value) focusScreen()
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="t('editor.update.title', { version: latest })"
    :description="t('editor.update.description')"
    :dismissible="!updating"
    :close="!updating"
    :content="{ onCloseAutoFocus: giveFocusBack }"
    scrollable
    :ui="{ content: 'max-w-2xl', footer: 'justify-end' }"
  >
    <template #body>
      <div
        v-if="status === 'pending' || status === 'idle'"
        role="status"
        class="space-y-3"
      >
        <span class="sr-only">{{ t('editor.common.loading') }}</span>
        <USkeleton class="h-6 w-40 motion-reduce:animate-none" />
        <USkeleton
          v-for="row in 4"
          :key="row"
          class="h-4 w-full motion-reduce:animate-none"
        />
      </div>
      <ChangelogList
        v-else-if="versions.length"
        :versions="versions"
        heading="h3"
      />
      <p v-else>
        {{ t('editor.update.newsFailed') }}
        <ULink
          :to="String(config.releaseNotes)"
          target="_blank"
          class="text-primary underline"
        >{{ t('editor.update.newsAtGitHub') }}</ULink>
      </p>
    </template>
    <template #footer>
      <UButton
        color="neutral"
        variant="outline"
        :disabled="updating"
        :label="t('editor.publish.close')"
        @click="open = false"
      />
      <UButton
        icon="i-lucide-refresh-cw"
        :loading="updating"
        :label="t('editor.update.action')"
        @click="start"
      />
    </template>
  </UModal>
</template>
