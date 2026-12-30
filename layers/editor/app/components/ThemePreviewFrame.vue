<script setup lang="ts">
import { until } from '@vueuse/core'
import type { Theme } from '../../../../theme-format.mjs'

// The blog in a theme that is not saved yet (pages/themes/preview.vue).
const props = defineProps<{
  theme: Theme
  // Its web fonts, as a stylesheet.
  fonts: string
  view: ThemeView
  width: number
}>()
const emit = defineEmits<{
  // The page is there, with what was measured in it, or could not be made.
  shown: [result: { measures: string, failed?: string }]
}>()

const { t } = useI18n()
const address = useRouter().resolve('/themes/preview').href
const frame = useTemplateRef('frame')

let ready = false
let run = 0
const waiting = ref(true)
function send() {
  if (!ready) return
  waiting.value = true
  const order: ThemePreviewOrder = { type: THEME_PREVIEW_SHOW, run: ++run, theme: props.theme, fonts: props.fonts, view: props.view }
  frame.value?.post(order)
}
// After the frame has its new width: the measures depend on it.
watch(() => [props.theme, props.view, props.width], send, { flush: 'post' })

const drawings = new Map<number, (picture?: Blob) => void>()
let lastDrawing = 0
const DRAWING_TIMEOUT_MS = 20_000

/** The top of the page as a picture, once it is there; nothing if the browser cannot draw it. */
async function draw(format: 'image/webp' | 'image/png', width: number): Promise<Blob | undefined> {
  // What was changed a moment ago is on its way to the frame first.
  await nextTick()
  await until(waiting).toBe(false, { timeout: DRAWING_TIMEOUT_MS })
  if (waiting.value) return undefined
  const id = ++lastDrawing
  return await new Promise((resolve) => {
    const timer = setTimeout(() => drawings.get(id)?.(), DRAWING_TIMEOUT_MS)
    drawings.set(id, (picture) => {
      clearTimeout(timer)
      drawings.delete(id)
      resolve(picture)
    })
    const order: ThemePreviewOrder = { type: THEME_PREVIEW_DRAW, id, format, width }
    frame.value?.post(order)
  })
}

function onMessage(data: unknown) {
  if (!isThemePreviewReport(data)) return
  if (data.type === THEME_PREVIEW_READY) {
    ready = true
    send()
  } else if (data.type === THEME_PREVIEW_DRAWN) {
    drawings.get(data.id)?.(data.picture)
  } else if (data.run === run) {
    waiting.value = false
    emit('shown', { measures: data.measures, failed: data.failed })
  }
}

defineExpose({ draw })
</script>

<template>
  <div class="relative size-full">
    <ScaledFrame
      ref="frame"
      :src="address"
      :title="t('editor.newTheme.preview.frameTitle')"
      :width="width"
      @message="onMessage"
    />
    <div
      v-if="waiting"
      class="pointer-events-none absolute inset-x-0 top-0"
    >
      <UProgress
        size="xs"
        :aria-label="t('editor.common.loading')"
      />
    </div>
  </div>
</template>
