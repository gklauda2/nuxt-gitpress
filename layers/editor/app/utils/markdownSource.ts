import { deleteCharBackwardStrict, history, historyKeymap, insertNewline, standardKeymap } from '@codemirror/commands'
import { HighlightStyle, Language, defineLanguageFacet, syntaxHighlighting } from '@codemirror/language'
import { closeSearchPanel, findNext, findPrevious, openSearchPanel, search, SearchQuery, setSearchQuery } from '@codemirror/search'
import { EditorState } from '@codemirror/state'
import type { Extension } from '@codemirror/state'
import { EditorView, keymap } from '@codemirror/view'
import { styleTags, tags } from '@lezer/highlight'
import { GFM, parser } from '@lezer/markdown'
import type { MarkdownConfig } from '@lezer/markdown'

// What the Markdown source is coloured by. The parser comes without the package
// `@codemirror/lang-markdown`, which brings HTML, CSS and JavaScript along.

const COMPONENT_LINE = /^:{2,}(?:[a-z][\w-]*.*)?$/i
const INLINE_COMPONENT = /^:[a-z][\w-]*(?=[[{])/i
const ATTRIBUTES = /^\{[^{}\n]+\}/

/** The components of the blog and what stands in braces behind an image. */
const components: MarkdownConfig = {
  defineNodes: [{ name: 'Component', block: true }, 'InlineComponent', 'Attributes'],
  parseBlock: [{
    name: 'Component',
    before: 'HorizontalRule',
    parse(cx, line) {
      if (!COMPONENT_LINE.test(line.text.slice(line.pos).trimEnd())) return false
      cx.addElement(cx.elt('Component', cx.lineStart + line.pos, cx.lineStart + line.text.length))
      cx.nextLine()
      return true
    },
    endLeaf: (_cx, line) => COMPONENT_LINE.test(line.text.slice(line.pos).trimEnd())
  }],
  parseInline: [{
    name: 'Attributes',
    parse(cx, next, pos) {
      const before = pos > cx.offset ? cx.slice(pos - 1, pos) : ''
      if (next === 58 /* : */ && !/[\w:]/.test(before)) {
        const name = INLINE_COMPONENT.exec(cx.slice(pos, cx.end))?.[0]
        return name ? cx.addElement(cx.elt('InlineComponent', pos, pos + name.length)) : -1
      }
      if (next === 123 /* { */ && /\S/.test(before)) {
        const text = ATTRIBUTES.exec(cx.slice(pos, cx.end))?.[0]
        return text ? cx.addElement(cx.elt('Attributes', pos, pos + text.length)) : -1
      }
      return -1
    }
  }],
  props: [styleTags({
    'Component InlineComponent': tags.keyword,
    'Attributes': tags.attributeName,
    'HTMLBlock HTMLTag': tags.tagName
  })]
}

const markdown = new Language(defineLanguageFacet(), parser.configure([GFM, components]), [], 'markdown')

// The colours of the administration, light and dark (`editor.css` sees to
// their contrast). Size and font stay the same, so that no line moves.
const colours = HighlightStyle.define([
  { tag: tags.heading, color: 'var(--ui-primary)', fontWeight: '700' },
  { tag: tags.strong, fontWeight: '700' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.strikethrough, textDecoration: 'line-through' },
  { tag: tags.link, color: 'var(--ui-info)' },
  { tag: [tags.url, tags.labelName, tags.string], color: 'var(--ui-info)' },
  { tag: tags.monospace, color: 'var(--ui-success)' },
  { tag: tags.quote, color: 'var(--ui-text-toned)', fontStyle: 'italic' },
  { tag: [tags.keyword, tags.tagName], color: 'var(--ui-secondary)' },
  { tag: tags.attributeName, color: 'var(--ui-warning)' },
  { tag: [tags.processingInstruction, tags.contentSeparator, tags.comment], color: 'var(--ui-text-muted)' }
])

const look = EditorView.theme({
  '&': { fontSize: '13px' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--font-mono, ui-monospace, monospace)', lineHeight: '1.625' },
  '.cm-content': { padding: '0.75rem 0', minHeight: '33.5rem', caretColor: 'currentColor' },
  '.cm-line': { padding: '0 1rem' },
  '.cm-panels': { zIndex: '10', color: 'var(--ui-text)', backgroundColor: 'var(--ui-bg-elevated)' },
  '.cm-panels-top': { borderBottom: '1px solid var(--ui-border)' },
  '.cm-panel.cm-search': { padding: '0.5rem 2.5rem 0.5rem 1rem', fontFamily: 'inherit' },
  // Whole words, patterns and selecting all of them are for programs, not for texts.
  '.cm-panel.cm-search label:not(:has([name=case])), .cm-search [name=select]': { display: 'none' },
  '.cm-panel.cm-search label': { display: 'inline-flex', alignItems: 'center', gap: '0.375rem', fontSize: '13px' },
  '.cm-search .cm-textfield': { fontSize: '13px', padding: '0.25rem 0.5rem', border: '1px solid var(--ui-border-accented)', borderRadius: '0.25rem', backgroundColor: 'var(--ui-bg)' },
  '.cm-search .cm-button': { fontSize: '13px', padding: '0.25rem 0.5rem', border: '1px solid var(--ui-border-accented)', borderRadius: '0.25rem', backgroundColor: 'var(--ui-bg)', backgroundImage: 'none' },
  '.cm-search :is(input, button):focus-visible': { outline: '2px solid var(--ui-primary)', outlineOffset: '1px' },
  '.cm-panel.cm-search [name=close]': { insetInlineEnd: '0.75rem', insetInlineStart: 'auto', top: '0.5rem', fontSize: '1.25rem', color: 'var(--ui-text-muted)' },
  '.cm-searchMatch': { backgroundColor: 'color-mix(in oklab, var(--ui-warning) 25%, transparent)' },
  '.cm-searchMatch-selected': { backgroundColor: 'color-mix(in oklab, var(--ui-warning) 50%, transparent)' },
  // No colour of the text can be read on both grounds.
  '.cm-searchMatch, .cm-searchMatch *': { color: 'var(--ui-text-highlighted)' }
})

// Long texts are drawn only as far as they can be seen, so the search of the
// browser would not find the rest: the editor has its own.
const scope = 'editor search-panel'
const searchKeys = keymap.of([
  { key: 'Mod-f', run: openSearchPanel, scope },
  { key: 'F3', run: findNext, shift: findPrevious, scope, preventDefault: true },
  { key: 'Mod-g', run: findNext, shift: findPrevious, scope, preventDefault: true },
  { key: 'Escape', run: closeSearchPanel, scope }
])

// What is searched and put in is meant as it is written: otherwise `C:\new`
// would come out with a line break. The panel forgets the option of `search`.
const literalSearch = EditorState.transactionFilter.of((transaction) => {
  const query = transaction.effects.find(effect => effect.is(setSearchQuery))?.value as SearchQuery | undefined
  if (!query || query.literal) return transaction
  const { search, replace, caseSensitive, regexp, wholeWord } = query
  return [transaction, { effects: setSearchQuery.of(new SearchQuery({ search, replace, caseSensitive, regexp, wholeWord, literal: true })) }]
})

/** Everything the source needs besides its text. The tab key moves on, as in any field. */
export const markdownSource: Extension = [
  markdown,
  syntaxHighlighting(colours),
  look,
  history(),
  EditorView.lineWrapping,
  search({ top: true, literal: true }),
  literalSearch,
  searchKeys,
  // Only the keys every field knows. The commands for programs indent, move and
  // delete lines, and their Enter and Backspace keys take away spaces.
  keymap.of([
    { key: 'Enter', run: insertNewline, shift: insertNewline },
    { key: 'Backspace', run: deleteCharBackwardStrict, shift: deleteCharBackwardStrict },
    ...standardKeymap,
    ...historyKeymap
  ])
]
