<script setup lang="ts">
// A link around an image that opens it in full size in a layer over the
// page. It stays a link to the file: without JavaScript, and for "open in a
// new tab", the browser shows the image itself.
//
// Both are only worth it if they show more than the page does. Once the image
// is laid out, the link is taken back where the file is not noticeably wider
// than the image already stands there (a thumbnail without a larger
// original). Where the file is wider but the window is not, as on a phone,
// the layer could not show more either: the link then simply opens the file,
// which the browser lets the visitor zoom into.
import type { ViewedImage } from '../utils/imageViewer'

const props = defineProps<{
  src: string
  alt?: string
  /** Width of the file in pixels, where the build knows it. */
  width?: number
}>()

const { t } = useI18n()
const { blog } = useAppConfig()
const show = inject(IMAGE_VIEWER, undefined)

const link = ref<HTMLElement>()
// The file is wider than the image on the page.
const worthwhile = ref(true)
// The window is wide enough for the layer to show that.
const layered = ref(true)

const label = computed(() => props.alt
  ? `${props.alt}: ${t('media.enlarge')}`
  : t('media.enlarge'))

function measure() {
  const image = link.value?.querySelector('img')
  if (!image) return
  const shown = image.getBoundingClientRect().width
  // Without a known width the loaded file tells it, if it is the full one.
  const full = props.width || (image.complete && image.currentSrc.endsWith(props.src) ? image.naturalWidth : 0)
  if (!shown || !full) return
  worthwhile.value = worthIt(full, shown, full)
  layered.value = worthIt(full, shown, window.innerWidth)
}

onMounted(() => {
  measure()
  link.value?.querySelector('img')?.addEventListener('load', measure)
  window.addEventListener('resize', measure, { passive: true })
})
onBeforeUnmount(() => {
  link.value?.querySelector('img')?.removeEventListener('load', measure)
  window.removeEventListener('resize', measure)
})

function open(event: MouseEvent) {
  if (!worthwhile.value || !layered.value) return
  // With a modifier key the visitor asks for a new tab or window.
  if (!show || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  // The images of the text in their order, each once: the picture of a post is
  // often in its text as well.
  const images: ViewedImage[] = []
  for (const element of document.querySelectorAll<HTMLElement>('[data-zoom]')) {
    const { zoom, zoomAlt } = element.dataset
    const caption = element.closest(`.${FIGURE_CLASS}`)?.querySelector(`.${CAPTION_CLASS}`)?.textContent ?? undefined
    const known = images.find(image => image.src === zoom)
    if (known) known.caption ??= caption
    else images.push({ src: zoom!, alt: zoomAlt ?? '', caption })
  }
  show(images, images.findIndex(image => image.src === props.src))
}
</script>

<template>
  <!-- Without `href` the element is no link: not focusable, not announced. -->
  <a
    ref="link"
    :href="worthwhile ? src : undefined"
    :aria-label="worthwhile ? label : undefined"
    :data-zoom="worthwhile ? src : undefined"
    :data-zoom-alt="worthwhile ? alt : undefined"
    :class="worthwhile ? blog.ui.viewer.link : undefined"
    @click="open"
  ><slot /></a>
</template>
