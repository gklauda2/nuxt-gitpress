<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { textDirection } from '../../../../languages.mjs'
import type { MediaItem } from '../composables/useMediaStore'

// An image of the media library in full size, in a layer over it. The arrow
// keys and the arrows at the edges lead to the images next to it; Escape, the
// button and a click beside the image close it. Which image comes next is up
// to the library, which selects it at the same time.
const props = defineProps<{
  item: MediaItem
  hasPrevious?: boolean
  hasNext?: boolean
}>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{
  step: [direction: -1 | 1]
  // The layer is gone: the focus belongs to the image shown last.
  closed: []
}>()

const { t, locale } = useI18n()

function step(direction: -1 | 1) {
  if (direction < 0 ? props.hasPrevious : props.hasNext) emit('step', direction)
}

useEventListener(window, 'keydown', (event: KeyboardEvent) => {
  if (!open.value || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  // Where one reads from right to left, the next image is on the left.
  const back = textDirection(locale.value) === 'rtl' ? 'ArrowRight' : 'ArrowLeft'
  step(event.key === back ? -1 : 1)
})

// A click too many of a double click, which opened the layer, does not close it.
function onBeside(event: MouseEvent) {
  if (event.detail < 2) open.value = false
}

function onCloseAutoFocus(event: Event) {
  event.preventDefault()
  emit('closed')
}
</script>

<template>
  <UModal
    v-model:open="open"
    fullscreen
    :title="item.name"
    :content="{ onCloseAutoFocus }"
    :ui="{ overlay: 'bg-black/85', content: 'divide-y-0 bg-transparent ring-0 shadow-none' }"
  >
    <template #content>
      <div
        class="flex size-full items-center justify-center px-2 py-12 sm:px-16"
        data-media-viewer
        @click.self="onBeside"
      >
        <!-- A light chequered ground: what is transparent shows as such, and dark lines on it stay visible. -->
        <img
          :key="item.path"
          :src="item.url"
          :alt="item.name"
          class="max-h-full max-w-full bg-[conic-gradient(#e4e4e7_25%,#f4f4f5_0_50%,#e4e4e7_0_75%,#f4f4f5_0)] bg-size-[12px_12px] object-contain"
        >
      </div>
      <!-- Always there, so that the focus does not get lost at either end. -->
      <UButton
        icon="i-lucide-chevron-left"
        :ui="{ leadingIcon: 'rtl:-scale-x-100' }"
        color="neutral"
        size="lg"
        class="absolute top-1/2 start-2 -translate-y-1/2"
        :disabled="!hasPrevious"
        :title="t('editor.media.previous')"
        :aria-label="t('editor.media.previous')"
        @click="step(-1)"
      />
      <UButton
        icon="i-lucide-chevron-right"
        :ui="{ leadingIcon: 'rtl:-scale-x-100' }"
        color="neutral"
        size="lg"
        class="absolute top-1/2 end-2 -translate-y-1/2"
        :disabled="!hasNext"
        :title="t('editor.media.next')"
        :aria-label="t('editor.media.next')"
        @click="step(1)"
      />
      <UButton
        icon="i-lucide-x"
        color="neutral"
        class="absolute top-2 end-2"
        :title="t('media.close')"
        :aria-label="t('media.close')"
        @click="open = false"
      />
    </template>
  </UModal>
</template>
