import { Extension } from '@tiptap/core'
import { Fragment, Slice, type Node as ContentNode, type ResolvedPos } from '@tiptap/pm/model'
import { Plugin, TextSelection, type EditorState } from '@tiptap/pm/state'
import { CellSelection, __pastedCells as pastedCells } from '@tiptap/pm/tables'
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table'

// Tables, as Markdown knows them (`| … | … |`). Without them the editor would
// drop a table when it opens a text, and saving would delete it from the file.
//
// A cell of a Markdown table is a single line. The editor therefore allows
// nothing in a cell that the file could not hold: one paragraph, in which
// Enter makes a line break (`<br>` in the file), and no cells that span
// several columns or rows.

/** Cells from a pasted table that span others become plain ones. */
const single = { default: 1, parseHTML: () => 1, renderHTML: () => ({}) }

const oneLine = {
  content: 'paragraph'
}

const cell = TableCell.extend({
  ...oneLine,
  addAttributes() {
    return { ...this.parent?.(), colspan: single, rowspan: single }
  }
})

const header = TableHeader.extend({
  ...oneLine,
  addAttributes() {
    return { ...this.parent?.(), colspan: single, rowspan: single }
  }
})

const table = Table.extend({
  // Without the empty lines it comes with: the document puts one between blocks.
  renderMarkdown(node, helpers, context) {
    return Table.config.renderMarkdown!.call(this, node, helpers, context).trim()
  },

  addKeyboardShortcuts() {
    return {
      ...this.parent?.(),
      Enter: ({ editor }) => editor.isActive('table') && editor.commands.setHardBreak()
    }
  }
})

const isCell = ($pos: ResolvedPos) => $pos.depth > 1 && ['tableCell', 'tableHeader'].includes($pos.node(-1).type.name)

/** Whether the cursor, or the selected text, is in a single cell. */
function inCell({ selection }: EditorState): boolean {
  return selection instanceof TextSelection && isCell(selection.$from) && selection.$from.sameParent(selection.$to)
}

function count(doc: ContentNode, name: string): number {
  let found = 0
  doc.forEach((node) => {
    if (node.type.name === name) found++
  })
  return found
}

/** What was copied as one line of text with breaks: all a cell can hold. */
function asOneLine(content: Fragment, lineBreak: ContentNode): Fragment {
  const parts: ContentNode[] = []
  content.descendants((node) => {
    if (!node.isTextblock) return true
    if (parts.length && node.content.size) parts.push(lineBreak)
    node.forEach(child => void parts.push(child))
    return false
  })
  // A piece of a line has no block around it.
  return parts.length ? Fragment.from(parts) : content.firstChild?.isInline ? content : Fragment.empty
}

const HAS_CELLS = /<t[dh][\s>]/i
const BLOCKS = 'table, thead, tbody, tfoot, tr, caption, p, div, ul, ol, li, dl, dt, dd, h1, h2, h3, h4, h5, h6, blockquote, pre'

/** The cells of a copied table, with line breaks in place of their paragraphs, lists and inner tables. */
function plainCells(html: string): string {
  if (!HAS_CELLS.test(html)) return html
  const { body } = new DOMParser().parseFromString(html, 'text/html')
  const cells = [...body.querySelectorAll('td, th')].filter(cell => !cell.parentElement?.closest('td, th'))
  // Cells without their table are lost on this way, and stay as they are.
  if (!cells.length) return html

  const isBreak = (node: Node | null | undefined) => node instanceof Element && node.tagName === 'BR'
  for (const cell of cells) {
    const line: Node[] = []
    const breakLine = () => {
      if (line.length && !isBreak(line.at(-1))) line.push(document.createElement('br'))
    }
    const collect = (parent: Node) => {
      for (const node of [...parent.childNodes]) {
        if (node instanceof Element && node.matches(BLOCKS)) {
          breakLine()
          collect(node)
          breakLine()
        } else if (node instanceof Element && node.matches('td, th')) {
          collect(node)
          line.push(document.createTextNode(' '))
        } else if (node.nodeType !== Node.TEXT_NODE || node.textContent?.trim() || (line.length && !isBreak(line.at(-1)))) {
          line.push(node)
        }
      }
    }
    collect(cell)
    while (line.length && (isBreak(line.at(-1)) || (line.at(-1)!.nodeType === Node.TEXT_NODE && !line.at(-1)!.textContent?.trim()))) line.pop()
    cell.replaceChildren(...line)
  }
  return body.innerHTML
}

// A cell keeps to its one line, also with what is pasted into it or typed.
const cellContent = Extension.create({
  name: 'cellContent',
  // Before the rules of the other extensions.
  priority: 1000,

  addProseMirrorPlugins() {
    return [new Plugin({
      // The rule for `---` also runs when a letter is composed (accents,
      // Chinese), without a key that `handleTextInput` below would see.
      filterTransaction(tr, state) {
        if (!tr.docChanged || !inCell(state) || tr.getMeta('history$')) return true
        return !(count(tr.doc, 'horizontalRule') > count(state.doc, 'horizontalRule') && count(tr.doc, 'table') > count(state.doc, 'table'))
      },

      props: {
        transformPastedHTML: plainCells,

        handlePaste(view, event, slice) {
          const { state } = view
          const several = state.selection instanceof CellSelection
          if (!slice.size || (!several && !inCell(state))) return false
          // Whole cells go into cells, which the table does itself. Not to be
          // seen from the slice alone: two lines have become two cells in it.
          if (HAS_CELLS.test(event.clipboardData?.getData('text/html') ?? '') && pastedCells(slice)) return false
          // An address pasted onto words becomes their link, as elsewhere.
          const text = slice.content.textBetween(0, slice.content.size, ' ').trim()
          if (!several && !state.selection.empty && /^(?:https?:\/\/|mailto:)\S+$/.test(text)) return false

          const line = new Slice(asOneLine(slice.content, state.schema.nodes.hardBreak!.create()), 0, 0)
          const { tr } = state
          if (several) {
            const cell = (state.selection as CellSelection).$anchorCell
            tr.replace(cell.pos + 2, cell.pos + cell.nodeAfter!.nodeSize - 2, line)
          } else {
            tr.replaceSelection(line)
          }
          view.dispatch(tr.scrollIntoView())
          return true
        },

        handleDrop(view, event, slice, moved) {
          const target = view.posAtCoords({ left: event.clientX, top: event.clientY })
          if (!target || !slice.size || !isCell(view.state.doc.resolve(target.pos))) return false
          const { tr, schema } = view.state
          if (moved) tr.deleteSelection()
          tr.insert(tr.mapping.map(target.pos), asOneLine(slice.content, schema.nodes.hardBreak!.create()))
          event.preventDefault()
          view.dispatch(tr)
          view.focus()
          return true
        },

        // `---` is a rule elsewhere; here it would tear the table in two.
        handleTextInput(view, from, to, text) {
          if (!inCell(view.state)) return false
          const { $from } = view.state.selection
          const line = $from.parent.textBetween(0, $from.parentOffset, undefined, '\uFFFC') + text
          if (!/^(?:---|—-|___\s|\*\*\*\s)$/.test(line)) return false
          view.dispatch(view.state.tr.insertText(text, from, to))
          return true
        }
      }
    })]
  }
})

export const tableExtensions = [table.configure({ resizable: false, renderWrapper: true }), TableRow, header, cell, cellContent]
