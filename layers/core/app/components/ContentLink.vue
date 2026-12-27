<script setup lang="ts">
// A link in a text. Addresses of the own site get the form every other link
// of the site has (with the closing slash): otherwise a page would be reached
// under two addresses, and the static build would write it twice.
const props = defineProps<{
  href?: string
}>()

defineOptions({ inheritAttrs: false })
const attrs = useAttrs()

// The link the build put around an image that has smaller steps
// (modules/media-steps.ts) only leads to the full file. Where images open in
// the layer, the image makes that link itself and this one steps aside:
// otherwise the image would count as linked and the layer would stay shut.
const fullImage = 'data-full-image' in attrs && !!props.href
const zooming = fullImage && inject(IMAGE_ZOOM, false) && !inject(INSIDE_LINK, false) && !!inject(IMAGE_VIEWER, undefined)

if (zooming) provide(FULL_IMAGE, props.href!)
// An image inside any other link leads where the link leads, not to its own file.
else provide(INSIDE_LINK, true)

const target = computed(() => props.href ? sitePath(props.href) : undefined)
</script>

<template>
  <slot v-if="zooming" />
  <a
    v-else
    v-bind="attrs"
    :href="target"
  ><slot /></a>
</template>
