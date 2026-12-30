<script setup lang="ts">
const props = defineProps<{
  // What the preview shows: a post or a static page, as it is being edited.
  content: PreviewContent
  // Width in which the preview renders the page (in pixels).
  width: number
}>()

const { t } = useI18n()

// The preview shows the language of the blog the screen works on.
const editing = useEditingLanguage()
const previewAddress = useRouter().resolve({ path: '/preview', query: editing.queryOf(editing.code) }).href

// This is how long the preview waits after the last input.
const UPDATE_DELAY_MS = 250

const frame = useTemplateRef('frame')
const frameReady = ref(false)

function send() {
  if (!frameReady.value) return
  const message: PreviewUpdateMessage = { type: PREVIEW_UPDATE, ...props.content }
  frame.value?.post(message)
}

function onMessage(data: unknown) {
  if ((data as { type?: unknown } | null)?.type !== PREVIEW_READY) return
  frameReady.value = true
  send()
}

let timer: ReturnType<typeof setTimeout> | undefined
watch(() => JSON.stringify(props.content), () => {
  clearTimeout(timer)
  timer = setTimeout(send, UPDATE_DELAY_MS)
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <ScaledFrame
    ref="frame"
    :src="previewAddress"
    :title="content.kind === 'post' ? t('editor.preview.frameTitle') : t('editor.preview.pageFrameTitle')"
    :width="width"
    @message="onMessage"
  />
</template>
