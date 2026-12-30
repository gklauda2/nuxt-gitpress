<script setup lang="ts">
// Tables in the toolbar: outside of one the button inserts a table, inside it
// opens the menu for rows and columns.
import type { DropdownMenuItem } from '@nuxt/ui'
import type { Editor } from '@tiptap/vue-3'

const props = defineProps<{
  editor: Editor
}>()

const { t } = useI18n()

const inside = computed(() => props.editor.isActive('table'))
// Markdown has a table only on its own level, not in a list or a quote.
const insertable = computed(() => props.editor.isEditable && !['listItem', 'blockquote', 'codeBlock'].some(name => props.editor.isActive(name)))

function insert() {
  // After selected words, not in their place.
  props.editor.chain().focus().setTextSelection(props.editor.state.selection.to).insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run()
}

const items = computed<DropdownMenuItem[][]>(() => {
  const { editor } = props
  // The cursor or one of the selected cells is in the head.
  let withHead = false
  for (const { $from, $to } of editor.state.selection.ranges) {
    editor.state.doc.nodesBetween($from.pos, $to.pos, (node) => {
      withHead ||= node.type.name === 'tableHeader'
    })
    withHead ||= $from.parent.type.name === 'tableHeader'
  }
  return [
    [
      // The first row is the head of the table: nothing can stand above it.
      { label: t('editor.toolbar.table.rowBefore'), icon: 'i-lucide-between-horizontal-start', disabled: withHead, onSelect: () => editor.chain().focus().addRowBefore().run() },
      { label: t('editor.toolbar.table.rowAfter'), icon: 'i-lucide-between-horizontal-end', onSelect: () => editor.chain().focus().addRowAfter().run() },
      { label: t('editor.toolbar.table.columnBefore'), icon: 'i-lucide-between-vertical-start', onSelect: () => editor.chain().focus().addColumnBefore().run() },
      { label: t('editor.toolbar.table.columnAfter'), icon: 'i-lucide-between-vertical-end', onSelect: () => editor.chain().focus().addColumnAfter().run() }
    ],
    [
      { label: t('editor.toolbar.table.deleteRow'), icon: 'i-lucide-rows-3', disabled: withHead, onSelect: () => editor.chain().focus().deleteRow().run() },
      { label: t('editor.toolbar.table.deleteColumn'), icon: 'i-lucide-columns-3', onSelect: () => editor.chain().focus().deleteColumn().run() },
      { label: t('editor.toolbar.table.deleteTable'), icon: 'i-lucide-trash-2', color: 'error', onSelect: () => editor.chain().focus().deleteTable().run() }
    ]
  ]
})

// Closing gives the focus back to the text, not to the button.
function focusText(event: Event) {
  event.preventDefault()
  props.editor.commands.focus()
}
</script>

<template>
  <UDropdownMenu
    v-if="inside"
    :items="items"
    :content="{ onCloseAutoFocus: focusText }"
  >
    <UTooltip :text="t('editor.toolbar.table.edit')">
      <UButton
        icon="i-lucide-table"
        trailing-icon="i-lucide-chevron-down"
        color="primary"
        variant="soft"
        size="sm"
        :aria-label="t('editor.toolbar.table.edit')"
      />
    </UTooltip>
  </UDropdownMenu>
  <UTooltip
    v-else
    :text="t('editor.toolbar.table.insert')"
  >
    <UButton
      icon="i-lucide-table"
      color="neutral"
      variant="ghost"
      size="sm"
      :disabled="!insertable"
      :aria-label="t('editor.toolbar.table.insert')"
      @click="insert"
    />
  </UTooltip>
</template>
