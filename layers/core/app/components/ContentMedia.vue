<script setup lang="ts">
// What `![description](address)` in a text becomes. Usually an image; an
// address that ends in an audio format becomes a player instead, with the
// description as its name. Markdown has no notation of its own for audio, and
// this one stays valid Markdown in every editor.
//
// `srcset`, `sizes`, `width` and `height` of an image come from
// `modules/media-steps.ts` and fall through to the element.
const props = defineProps<{
  src?: string
  alt?: string
}>()

// The attributes belong to the image, also where a link is put around it.
defineOptions({ inheritAttrs: false })

const { t } = useI18n()

// On a post or a page an image opens in full size, unless the text made it a
// link of its own or no layout is there to show it.
// The full file, where the image shows one of its smaller steps.
const full = inject(FULL_IMAGE, undefined)
const zoomable = inject(IMAGE_ZOOM, false) && !inject(INSIDE_LINK, false) && !!inject(IMAGE_VIEWER, undefined)

// Images load when they come near the screen, except the first one of the
// first post: see PostCard.
const leadImage = inject(LEAD_IMAGE, undefined)
const isLead = !!leadImage && !leadImage.claimed && !isAudioAddress(props.src ?? '')
if (isLead && leadImage) leadImage.claimed = true

const isAudio = computed(() => isAudioAddress(props.src ?? ''))
const fileName = computed(() => {
  const name = (props.src ?? '').split(/[?#]/)[0]?.split('/').pop() ?? ''
  try {
    return decodeURIComponent(name)
  } catch {
    // Not a valid escape (`100%.mp3`): the name as written.
    return name
  }
})
</script>

<template>
  <span
    v-if="isAudio"
    v-bind="$attrs"
    class="my-3 block"
  >
    <span
      v-if="alt"
      class="mb-1 block font-bold"
    >{{ alt }}</span>
    <!-- The browser's own player: start, pause, position and volume work with the keyboard. -->
    <audio
      controls
      preload="none"
      :src="src"
      :aria-label="alt || fileName"
      class="block w-full"
    />
    <a
      :href="src"
      download
      class="mt-1 inline-block text-meta"
    >{{ t('media.download', { name: fileName }) }}</a>
  </span>
  <ImageZoomLink
    v-else-if="zoomable && src"
    :src="full ?? src"
    :alt="alt"
    :width="Number($attrs.width) || undefined"
  >
    <img
      v-bind="$attrs"
      :src="src"
      :alt="alt ?? ''"
      :loading="isLead ? 'eager' : 'lazy'"
      :fetchpriority="isLead ? 'high' : undefined"
    >
  </ImageZoomLink>
  <img
    v-else
    v-bind="$attrs"
    :src="src"
    :alt="alt ?? ''"
    :loading="isLead ? 'eager' : 'lazy'"
    :fetchpriority="isLead ? 'high' : undefined"
  >
</template>
