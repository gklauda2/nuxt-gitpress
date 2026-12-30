<script setup lang="ts">
import { textDirection } from '../../../../languages.mjs'
import type { ViewedImage } from '../utils/imageViewer'

// The layer the images of a text open in. Escape, the button and a click
// beside or on the image close it; the dialog of Nuxt UI keeps the focus inside
// meanwhile and gives it back to the image afterwards. With several images,
// buttons, arrow keys and swiping lead to the next one.
const props = defineProps<{
  images: ViewedImage[]
}>()
const open = defineModel<boolean>('open', { required: true })
const index = defineModel<number>('index', { required: true })

const { t, locale } = useI18n()
const { blog } = useAppConfig()

const image = computed(() => props.images[index.value] ?? { src: '', alt: '' })
const several = computed(() => props.images.length > 1)

function go(step: number) {
  if (several.value) index.value = (index.value + step + props.images.length) % props.images.length
}

// Towards the end of the line is onwards, in either direction of writing.
const onwards = () => textDirection(locale.value) === 'rtl' ? -1 : 1

function onKeydown(event: KeyboardEvent) {
  if (!open.value || event.altKey || event.ctrlKey || event.metaKey) return
  if (event.key === 'ArrowRight') go(onwards())
  else if (event.key === 'ArrowLeft') go(-onwards())
  else return
  event.preventDefault()
}

// Wherever the focus is: a click on the counter takes it off the buttons.
onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))

const SWIPE_PX = 50
let start: { x: number, y: number } | undefined
function onTouchStart({ touches }: TouchEvent) {
  // Two fingers enlarge the page.
  start = touches.length === 1 ? { x: touches[0]!.clientX, y: touches[0]!.clientY } : undefined
}
function onTouchEnd(event: TouchEvent) {
  const end = event.changedTouches[0]
  // In an enlarged page one finger moves the image about.
  if (!start || !end || event.touches.length || (window.visualViewport?.scale ?? 1) > 1.01) return
  const across = end.clientX - start.x
  if (Math.abs(across) < SWIPE_PX || Math.abs(across) < Math.abs(end.clientY - start.y)) return
  go(across < 0 ? onwards() : -onwards())
  // Otherwise the click that follows would close the layer.
  event.preventDefault()
}
</script>

<template>
  <UModal
    v-model:open="open"
    fullscreen
    :title="image.alt || t('media.viewer')"
    :ui="{ overlay: blog.ui.viewer.overlay, content: blog.ui.viewer.content }"
  >
    <template #content>
      <div class="contents">
        <UButton
          icon="i-lucide-x"
          color="neutral"
          variant="solid"
          :aria-label="t('media.close')"
          :class="blog.ui.viewer.close"
          @click="open = false"
        />
        <div
          :class="blog.ui.viewer.stage"
          @click="open = false"
          @touchstart.passive="onTouchStart"
          @touchend="onTouchEnd"
        >
          <img
            :key="image.src"
            :src="image.src"
            :alt="image.alt"
            :class="blog.ui.viewer.image"
          >
        </div>
        <!-- Always there, so that a caption that comes up is read out. -->
        <div role="status">
          <p
            v-if="image.caption"
            :class="blog.ui.viewer.caption"
          >
            {{ image.caption }}
          </p>
        </div>
        <template v-if="several">
          <UButton
            icon="i-lucide-chevron-left"
            color="neutral"
            variant="solid"
            :aria-label="t('media.previous')"
            :class="blog.ui.viewer.previous"
            @click="go(-1)"
          />
          <UButton
            icon="i-lucide-chevron-right"
            color="neutral"
            variant="solid"
            :aria-label="t('media.next')"
            :class="blog.ui.viewer.next"
            @click="go(1)"
          />
          <p
            role="status"
            :class="blog.ui.viewer.counter"
          >
            {{ index + 1 }} / {{ images.length }}
          </p>
        </template>
      </div>
    </template>
  </UModal>
</template>
