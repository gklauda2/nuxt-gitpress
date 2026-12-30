<script setup lang="ts">
import type { EditorToolbarItem } from '@nuxt/ui'
import type { Editor } from '@tiptap/vue-3'
import type { MediaItem } from '../composables/useMediaStore'

// Markdown text of a post, a page or a sidebar box. The editor reads and
// writes Markdown directly.
const model = defineModel<string>({ required: true })

const props = defineProps<{
  // Offers the scissors that set the excerpt marker. Only posts have one.
  excerptMarker?: boolean
}>()

// The text holds something this editor would lose (see `textLoss.ts`).
const emit = defineEmits<{ unsuited: [] }>()

const { t } = useI18n()
const { extensions, starterKit } = useBlogEditorExtensions()
const { direction, textLanguage } = useEditingLanguage()

// Before anyone can type, the text is compared with what the editor would write
// for it: the first change replaces the whole text by that. Until then nothing
// it writes is taken over, because it does so by itself when it starts: it adds
// an empty line to a text that ends in a list or a table.
const field = useTemplateRef<{ editor?: Editor }>('field')
const checked = ref(false)
const text = computed({
  get: () => model.value,
  set: (written) => {
    if (checked.value) model.value = written
  }
})
onMounted(async () => {
  const editor = field.value?.editor
  if (!editor || await losesText(model.value, () => editor.getMarkdown(), () => editor.state.doc.textContent)) return emit('unsuited')
  if (!editor.isInitialized) await new Promise<unknown>(resolve => editor.on('create', resolve))
  checked.value = true
})

// A table cannot hold a rule: it would be torn in two.
const handlers = {
  horizontalRule: {
    canExecute: (editor: Editor) => !editor.isActive('table') && editor.can().setHorizontalRule(),
    execute: (editor: Editor) => editor.chain().focus().setHorizontalRule(),
    isActive: (editor: Editor) => editor.isActive('horizontalRule'),
    isDisabled: undefined
  }
}

// Insert an image from the media library at the cursor.
const pickerOpen = ref(false)
const pickerEditor = shallowRef<Editor>()

function pickImage(editor: Editor) {
  pickerEditor.value = editor
  pickerOpen.value = true
}

// Between picking and inserting, the description of the image is asked for.
const altOpen = ref(false)
const pickedImage = shallowRef<MediaItem>()

function describeImage(item: MediaItem) {
  pickedImage.value = item
  altOpen.value = true
}

// What was picked decides how it gets into the text: an image is asked for
// its description, an audio file becomes a player (the notation of an image
// with the name as title), any other file a link.
function insertPicked(item: MediaItem) {
  if (item.kind === 'image') return describeImage(item)
  const title = item.name.replace(/\.[a-z0-9]+$/i, '')
  const chain = pickerEditor.value?.chain().focus()
  if (item.kind === 'audio') chain?.setImage({ src: item.url, alt: title }).run()
  else chain?.insertContent({ type: 'text', text: item.name, marks: [{ type: 'link', attrs: { href: item.url } }] }).run()
}

function insertImage(item: MediaItem, alt: string) {
  const editor = pickerEditor.value
  // Another file in place of the selected image: its width, place and link stay.
  if (editor?.isActive('image')) editor.chain().focus().updateAttributes('image', { src: item.url, alt, title: null }).run()
  else editor?.chain().focus().setImage({ src: item.url, alt }).run()
}

// With an image selected the bar has the tools for that image: letters and
// paragraphs have nothing to do with it.
const imageSelected = computed(() => {
  const editor = field.value?.editor
  return !!editor?.isActive('image') && !isAudioAddress(String(editor.getAttributes('image').src ?? ''))
})

const history = computed(() => [{
  kind: 'undo',
  icon: 'i-lucide-undo',
  tooltip: { text: t('editor.toolbar.undo') }
}, {
  kind: 'redo',
  icon: 'i-lucide-redo',
  tooltip: { text: t('editor.toolbar.redo') }
}] satisfies EditorToolbarItem[])

const toolbarItems = computed(() => imageSelected.value ? imageItems.value : textItems.value)

const imageItems = computed(() => [
  history.value,
  [{
    slot: 'link' as const,
    icon: 'i-lucide-link'
  }, {
    slot: 'image' as const,
    icon: 'i-lucide-image'
  }],
  [{
    slot: 'imageTools' as const,
    icon: 'i-lucide-move-horizontal'
  }]
] satisfies EditorToolbarItem[][])

const textItems = computed(() => [
  history.value,
  // Buttons of their own instead of a menu, whose sign on plain text was a T
  // that nobody looks behind for a heading. A second click makes it text again.
  [{
    kind: 'heading',
    level: 2,
    icon: 'i-lucide-heading-2',
    tooltip: { text: t('editor.toolbar.heading') }
  }, {
    kind: 'heading',
    level: 3,
    icon: 'i-lucide-heading-3',
    tooltip: { text: t('editor.toolbar.subheading') }
  }],
  [{
    kind: 'mark',
    mark: 'bold',
    icon: 'i-lucide-bold',
    tooltip: { text: t('editor.toolbar.bold') }
  }, {
    kind: 'mark',
    mark: 'italic',
    icon: 'i-lucide-italic',
    tooltip: { text: t('editor.toolbar.italic') }
  }, {
    kind: 'mark',
    mark: 'strike',
    icon: 'i-lucide-strikethrough',
    tooltip: { text: t('editor.toolbar.strike') }
  }, {
    kind: 'mark',
    mark: 'code',
    icon: 'i-lucide-code',
    tooltip: { text: t('editor.toolbar.code') }
  }],
  [{
    kind: 'bulletList',
    icon: 'i-lucide-list',
    tooltip: { text: t('editor.toolbar.bulletList') }
  }, {
    kind: 'orderedList',
    icon: 'i-lucide-list-ordered',
    tooltip: { text: t('editor.toolbar.orderedList') }
  }, {
    kind: 'blockquote',
    icon: 'i-lucide-quote',
    tooltip: { text: t('editor.toolbar.blockquote') }
  }, {
    kind: 'codeBlock',
    icon: 'i-lucide-square-code',
    tooltip: { text: t('editor.toolbar.codeBlock') }
  }, {
    kind: 'horizontalRule',
    icon: 'i-lucide-minus',
    tooltip: { text: t('editor.toolbar.horizontalRule') }
  }],
  [{
    slot: 'link' as const,
    icon: 'i-lucide-link'
  }, {
    slot: 'image' as const,
    icon: 'i-lucide-image'
  }, {
    slot: 'table' as const,
    icon: 'i-lucide-table'
  }, ...(props.excerptMarker
    ? [{
        slot: 'readMore' as const,
        icon: 'i-lucide-scissors'
      }]
    : [])]
] satisfies EditorToolbarItem[][])

// Floating menu on selected text: only what needs a selection.
// Everything else (blocks, inserting) stays in the fixed bar, because it has
// to be reachable without a selection.
const bubbleItems = computed(() => [
  [{
    kind: 'mark',
    mark: 'bold',
    icon: 'i-lucide-bold',
    tooltip: { text: t('editor.toolbar.bold') }
  }, {
    kind: 'mark',
    mark: 'italic',
    icon: 'i-lucide-italic',
    tooltip: { text: t('editor.toolbar.italic') }
  }, {
    slot: 'link' as const,
    icon: 'i-lucide-link'
  }]
] satisfies EditorToolbarItem[][])

// Only on selected text, not on a selected image or the excerpt boundary
// (there the selection carries a node instead of text).
function showBubble({ editor, state }: { editor: { isEditable: boolean }, state: { selection: object & { empty: boolean } } }) {
  const { selection } = state
  return editor.isEditable && !selection.empty && !('node' in selection)
}
</script>

<template>
  <UEditor
    ref="field"
    v-slot="{ editor }"
    v-model="text"
    :handlers="handlers"
    :class="{ invisible: !checked }"
    content-type="markdown"
    :dir="direction"
    :lang="textLanguage"
    :extensions="extensions"
    :starter-kit="starterKit"
    :image="false"
    :mention="false"
    :placeholder="t('editor.post.text.placeholder')"
    :ui="{ base: 'min-h-80 px-4 py-3' }"
  >
    <UEditorToolbar
      :editor="editor"
      :items="toolbarItems"
      layout="fixed"
      class="sticky top-0 z-10 overflow-x-auto border-b border-default bg-default px-2 py-1"
    >
      <template #link>
        <EditorLinkPopover :editor="editor" />
      </template>

      <template #image>
        <UTooltip :text="t('editor.toolbar.image')">
          <UButton
            icon="i-lucide-image"
            color="neutral"
            variant="ghost"
            size="sm"
            :aria-label="t('editor.toolbar.image')"
            @click="pickImage(editor)"
          />
        </UTooltip>
      </template>

      <template #imageTools>
        <EditorImageTools :editor="editor" />
      </template>

      <template #table>
        <EditorTableMenu :editor="editor" />
      </template>

      <template #readMore>
        <UTooltip :text="t('editor.toolbar.readMore')">
          <UButton
            icon="i-lucide-scissors"
            color="neutral"
            variant="ghost"
            size="sm"
            :disabled="editor.isActive('readMore') || editor.isActive('table')"
            :aria-label="t('editor.toolbar.readMore')"
            @click="editor.chain().focus().insertReadMore().run()"
          />
        </UTooltip>
      </template>
    </UEditorToolbar>

    <UEditorToolbar
      :editor="editor"
      :items="bubbleItems"
      layout="bubble"
      :should-show="showBubble"
    >
      <template #link>
        <EditorLinkPopover :editor="editor" />
      </template>
    </UEditorToolbar>
  </UEditor>

  <MediaPicker
    v-model:open="pickerOpen"
    @select="insertPicked"
  />
  <ImageAltModal
    v-model:open="altOpen"
    :item="pickedImage"
    @insert="insertImage"
  />
</template>
