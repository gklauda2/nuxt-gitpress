<script setup lang="ts">
// Only for the owner, where nobody else may publish: what the others changed
// on the site and what therefore waits, with the button that puts it online.
import type { WaitingChange } from '../../shared/utils/waitingChanges'

const SHOWN = 5

const { t } = useI18n()
const toast = useToast()
const blogText = useBlogText()
const { config, target, client } = useEditorSession()
const { owner, write, afterSaving } = usePublishRights()

// Without an answer nothing is said: the list of posts is what one came for.
const { data: waiting, refresh, clear } = useLazyAsyncData('admin-waiting-changes',
  () => client().waitingChanges(target.value, owner.value, config.publicPath),
  { default: () => [] as WaitingChange[] })

// Whatever the owner saves on this list puts it online as well.
watch(useCommitted(), () => { if (!publishing.value) void refresh() })

const publishing = ref(false)
async function publish() {
  publishing.value = true
  try {
    await write({ release: true, message: blogText('editor.commit.released') })
    clear()
    toast.add({ id: 'saved', title: t('editor.waiting.published'), description: afterSaving(), color: 'success', icon: 'i-lucide-check' })
    focusScreen()
  } catch (error) {
    toast.add({
      title: t('editor.waiting.failed'),
      description: error instanceof Error ? error.message : t('editor.common.unknownError'),
      color: 'error',
      icon: 'i-lucide-triangle-alert',
      duration: 0
    })
    void refresh()
  } finally {
    publishing.value = false
  }
}
</script>

<template>
  <UAlert
    v-if="waiting.length"
    color="info"
    variant="subtle"
    icon="i-lucide-hourglass"
    :title="t('editor.waiting.title')"
    :actions="[{ label: t('editor.publishing.publish'), icon: 'i-lucide-send', loading: publishing, onClick: publish }]"
    class="shrink-0"
  >
    <template #description>
      <ul>
        <li
          v-for="change in waiting.slice(0, SHOWN)"
          :key="change.sha"
        >
          <bdi>{{ change.message }}</bdi> · <bdi>{{ change.name }}</bdi>
        </li>
      </ul>
      <p v-if="waiting.length > SHOWN">
        {{ t('editor.waiting.more', { count: waiting.length - SHOWN }, waiting.length - SHOWN) }}
      </p>
      <p class="mt-1">
        {{ t('editor.waiting.help') }}
      </p>
    </template>
  </UAlert>
</template>
