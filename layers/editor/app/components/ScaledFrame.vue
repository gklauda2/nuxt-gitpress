<script setup lang="ts">
import { useElementSize } from '@vueuse/core'

// A page of the blog in an iframe, for the previews of the administration.
//
// The breakpoints of the theme depend on the window width. The iframe
// therefore always gets the full target width and, if the column is narrower,
// is scaled down as a whole: that way "Desktop" shows the desktop layout even
// in half a column, and not the one for the phone.
const props = defineProps<{
  src: string
  title: string
  // Width in which the page is rendered (in pixels).
  width: number
}>()
const emit = defineEmits<{
  // From this page only.
  message: [data: unknown]
}>()

const stage = ref<HTMLElement>()
const frame = ref<HTMLIFrameElement>()

const { width: stageWidth, height: stageHeight } = useElementSize(stage)
const scale = computed(() => stageWidth.value ? Math.min(1, stageWidth.value / props.width) : 1)
const frameStyle = computed(() => ({
  width: `${props.width}px`,
  height: `${stageHeight.value / scale.value}px`,
  transform: `scale(${scale.value})`,
  left: `${Math.max(0, (stageWidth.value - props.width * scale.value) / 2)}px`
}))

/** Only a plain copy of the message can go. */
function post(message: unknown) {
  frame.value?.contentWindow?.postMessage(JSON.parse(JSON.stringify(message)), window.location.origin)
}

function onMessage(event: MessageEvent) {
  if (event.origin !== window.location.origin || !frame.value || event.source !== frame.value.contentWindow) return
  emit('message', event.data)
}
onMounted(() => window.addEventListener('message', onMessage))
onBeforeUnmount(() => window.removeEventListener('message', onMessage))

defineExpose({ post })
</script>

<template>
  <div
    ref="stage"
    class="relative size-full overflow-hidden"
  >
    <iframe
      ref="frame"
      :src="src"
      :title="title"
      class="absolute top-0 origin-top-left border-0 bg-white shadow-lg"
      :style="frameStyle"
    />
  </div>
</template>
