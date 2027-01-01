<script setup lang="ts">
import type { EditingLock } from '../composables/useEditingLock'

// Says that somebody else is editing the post or page on the screen: a window
// in front of it, and after "View only" a line above it.
const props = defineProps<{
  lock: EditingLock
  // A question about the text is open: one window after the other.
  asking: boolean
  // The list the post or page is in.
  list: string
}>()

const { t } = useI18n()

// Kept while the window closes, so that its text does not change on the way out.
const shown = ref({ title: '', hint: '' })
watchEffect(() => {
  const { state, holder } = props.lock
  if (state === 'open') return
  const name = holder?.login ?? ''
  if (state === 'free') shown.value = { title: t('editor.lock.free'), hint: t('editor.lock.freeHint') }
  else if (state === 'lost') shown.value = { title: holder?.self ? t('editor.lock.lostSelf') : t('editor.lock.lost', { name }), hint: t('editor.lock.lostHint') }
  else shown.value = holder?.self ? { title: t('editor.lock.heldSelf'), hint: t('editor.lock.heldSelfHint') } : { title: t('editor.lock.held', { name }), hint: t('editor.lock.heldHint', { name }) }
})
// What had the focus before cannot be used while somebody else is writing.
function onCloseAutoFocus(event: Event) {
  event.preventDefault()
  focusScreen()
}

const label = computed(() => t(props.lock.state === 'free' ? 'editor.common.edit' : 'editor.lock.take'))
</script>

<template>
  <UModal
    :open="lock.blocked && !lock.looking && !asking"
    :title="shown.title"
    :description="shown.hint"
    :dismissible="false"
    :close="false"
    :content="{ onCloseAutoFocus }"
    :ui="{ footer: 'flex-wrap justify-end' }"
  >
    <template #footer>
      <UButton
        color="neutral"
        variant="ghost"
        :to="list"
      >
        {{ t('editor.lock.back') }}
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        icon="i-lucide-eye"
        :disabled="lock.busy"
        @click="lock.looking = true"
      >
        {{ t('editor.lock.look') }}
      </UButton>
      <UButton
        icon="i-lucide-pencil"
        :loading="lock.busy"
        @click="lock.edit()"
      >
        {{ label }}
      </UButton>
    </template>
  </UModal>

  <UAlert
    v-if="lock.blocked && lock.looking"
    role="status"
    color="warning"
    variant="subtle"
    icon="i-lucide-lock"
    :title="shown.title"
    orientation="horizontal"
    class="shrink-0 rounded-none"
    :actions="[{ label, color: 'neutral', variant: 'outline', loading: lock.busy, onClick: () => lock.edit() }]"
  />
</template>
