<script setup lang="ts">
import type { ViewedImage } from '../utils/imageViewer'

// The layer an image opens in. Escape, the button and a click beside or on
// the image close it; the dialog of Nuxt UI keeps the focus inside meanwhile
// and gives it back to the image afterwards.
defineProps<{
  image: ViewedImage
}>()
const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const { blog } = useAppConfig()
</script>

<template>
  <UModal
    v-model:open="open"
    fullscreen
    :title="image.alt || t('media.viewer')"
    :ui="{ overlay: blog.ui.viewer.overlay, content: blog.ui.viewer.content }"
  >
    <template #content>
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
      >
        <img
          :src="image.src"
          :alt="image.alt"
          :class="blog.ui.viewer.image"
        >
      </div>
    </template>
  </UModal>
</template>
