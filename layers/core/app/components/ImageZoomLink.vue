<script setup lang="ts">
// A link around an image that opens it in full size in a layer over the
// page. It stays a link to the file: without JavaScript, and for "open in a
// new tab", the browser shows the image itself.
const props = defineProps<{
  src: string
  alt?: string
}>()

const { t } = useI18n()
const { blog } = useAppConfig()
const show = inject(IMAGE_VIEWER, undefined)

const label = computed(() => props.alt
  ? `${props.alt}: ${t('media.enlarge')}`
  : t('media.enlarge'))

function open(event: MouseEvent) {
  // With a modifier key the visitor asks for a new tab or window.
  if (!show || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  show({ src: props.src, alt: props.alt ?? '' })
}
</script>

<template>
  <a
    :href="src"
    :aria-label="label"
    :class="blog.ui.viewer.link"
    @click="open"
  ><slot /></a>
</template>
