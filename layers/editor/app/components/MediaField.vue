<script setup lang="ts">
import { refDebounced } from '@vueuse/core'
import type { MediaItem } from '../composables/useMediaStore'

// A field for the address of an image, with a button that fills it from the
// media library. Belongs inside a UFormField, which gives it its label.
const model = defineModel<string>({ required: true })

const { t } = useI18n()

// Not one request for every letter of an address that is typed.
const shown = refDebounced(model, 600)

const pickerOpen = ref(false)

function onPicked(item: MediaItem) {
  model.value = item.url
}
</script>

<template>
  <UFieldGroup
    dir="ltr"
    class="w-full"
  >
    <UInput
      v-model="model"
      placeholder="/uploads/…"
      class="min-w-0 flex-1"
    />
    <UTooltip :text="t('editor.post.fields.pickFromLibrary')">
      <UButton
        icon="i-lucide-image"
        color="neutral"
        variant="outline"
        :aria-label="t('editor.post.fields.pickFromLibrary')"
        @click="pickerOpen = true"
      />
    </UTooltip>
  </UFieldGroup>

  <img
    v-if="shown"
    :key="shown"
    :src="shown"
    alt=""
    class="mt-2 max-h-32 max-w-full rounded-md"
  >

  <MediaPicker
    v-model:open="pickerOpen"
    images-only
    @select="onPicked"
  />
</template>
