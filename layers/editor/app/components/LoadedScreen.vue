<script setup lang="ts" generic="T">
import type { AsyncDataRequestStatus } from '#app'

// A screen whose content comes from GitHub. It is there at once, with its
// title and a sign that it is loading; what works on the data is only put in
// when the data is there, so it can start from it. Goes with
// `useLazyAsyncData`: waiting for the data in the page itself would keep the
// screen before it standing, as if the click had done nothing.
const props = defineProps<{
  title: string
  data: T | null | undefined
  status: AsyncDataRequestStatus
  error: Error | null | undefined
  // Heading of the message if loading fails.
  failed: string
  // Asks for the data again after a failure.
  retry: () => unknown
}>()

defineSlots<{
  default: (props: { loaded: T }) => unknown
  // Controls in the header that work without the data.
  actions?: () => unknown
}>()

const { t } = useI18n()

// What came first stays: the screen works on it from then on. Should the data
// be fetched again (Nuxt does so in development when a file changes), an open
// screen with unsaved changes must not disappear.
const loaded = shallowRef<T>()
watch(() => props.status, (status) => {
  if (status === 'success' && props.data) loaded.value ??= props.data
}, { immediate: true })

// The turning sign and the message are only visible: the same in words.
const { polite: announce } = useAnnouncer()
onMounted(() => {
  watch(() => props.status, (status) => {
    if (loaded.value) return
    if (status === 'error') announce(props.failed)
    else if (status !== 'success') announce(t('editor.common.loading'))
  }, { immediate: true })
})

// The button goes away with the message: the focus goes to what replaces it.
const waiting = useTemplateRef('waiting')
async function tryAgain() {
  void props.retry()
  await nextTick()
  waiting.value?.focus()
}
</script>

<template>
  <slot
    v-if="loaded"
    :loaded="loaded"
  />
  <AdminPanel
    v-else
    :title="title"
  >
    <template #actions>
      <slot name="actions" />
    </template>

    <UAlert
      v-if="status === 'error'"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="failed"
      :description="error?.message"
      :actions="[{ label: t('editor.common.retry'), icon: 'i-lucide-refresh-cw', color: 'neutral', variant: 'outline', onClick: () => { void tryAgain() } }]"
    />
    <div
      v-else
      ref="waiting"
      tabindex="-1"
      class="flex flex-1 items-center justify-center gap-2 p-6 text-muted outline-none"
    >
      <UIcon
        name="i-lucide-loader-circle"
        class="size-5 shrink-0 animate-spin"
        aria-hidden="true"
      />
      {{ t('editor.common.loading') }}
    </div>
  </AdminPanel>
</template>
