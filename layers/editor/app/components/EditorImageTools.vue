<script setup lang="ts">
// Where the selected image stands and its largest width in pixels. The site
// shows it no wider than that, and never wider than the text or the image itself.
import type { Editor } from '@tiptap/vue-3'
import type { ImageAlign } from '../../../core/shared/utils/imagePlace'

const props = defineProps<{
  editor: Editor
}>()

const { t } = useI18n()

const place = computed(() => imagePlace(props.editor.getAttributes('image')))

const aligns = computed(() => [
  { align: 'left', icon: 'i-lucide-align-horizontal-justify-start', label: t('editor.toolbar.imageLeft') },
  { align: 'center', icon: 'i-lucide-align-horizontal-justify-center', label: t('editor.toolbar.imageCenter') },
  { align: 'right', icon: 'i-lucide-align-horizontal-justify-end', label: t('editor.toolbar.imageRight') }
] satisfies Array<{ align: ImageAlign, icon: string, label: string }>)

/** Changes the attribute alone: the image stays selected. */
function set(position: number, name: 'width' | 'align', value: unknown) {
  const { state, view } = props.editor
  if (state.doc.nodeAt(position)?.type.name !== 'image') return
  view.dispatch(state.tr.setNodeAttribute(position, name, value))
}

// A second click takes the place back.
function toggle(align: ImageAlign) {
  set(props.editor.state.selection.from, 'align', place.value.align === align ? null : align)
  // The keyboard goes on with the image: delete, undo.
  props.editor.view.focus()
}

const typed = ref<number>()
// Also with the next image, where that has the same width or none either.
watch([() => props.editor.state.selection.from, () => place.value.width], () => { typed.value = place.value.width }, { immediate: true })

// The image the field belongs to: with a click on another one, that is
// selected before the field gives its value away.
let position: number | undefined
function remember() {
  position = props.editor.state.selection.from
}

function apply() {
  if (position === undefined) return
  const { width } = imagePlace({ width: typed.value })
  const current = props.editor.state.doc.nodeAt(position)?.attrs.width ?? undefined
  if (width !== current) set(position, 'width', width ?? null)
  // What is no width does not stay in the field.
  else typed.value = place.value.width
}

function onKeydown(event: KeyboardEvent) {
  // The shortcut for saving is to save what stands in the field.
  if (event.key === 'Enter' || event.ctrlKey || event.metaKey) apply()
  if (event.key === 'Enter') event.preventDefault()
}
</script>

<template>
  <div class="flex items-center gap-0.5">
    <UTooltip
      v-for="{ align, icon, label } in aligns"
      :key="align"
      :text="label"
    >
      <UButton
        :icon="icon"
        :color="place.align === align ? 'primary' : 'neutral'"
        :variant="place.align === align ? 'soft' : 'ghost'"
        size="sm"
        :aria-label="label"
        :aria-pressed="place.align === align"
        @click="toggle(align)"
      />
    </UTooltip>

    <UTooltip :text="t('editor.toolbar.imageWidthHint')">
      <label class="ms-2 flex items-center gap-1.5 text-sm text-muted">
        {{ t('editor.toolbar.imageWidth') }}
        <PixelInput
          v-model="typed"
          size="sm"
          :placeholder="String(widthLimit(place) ?? '')"
          class="w-20"
          @focus="remember"
          @change="apply"
          @blur="apply"
          @keydown="onKeydown"
        />
        px
      </label>
    </UTooltip>
  </div>
</template>
