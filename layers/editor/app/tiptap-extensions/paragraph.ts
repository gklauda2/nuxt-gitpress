import { Paragraph } from '@tiptap/extension-paragraph'

// Paragraph that keeps an image standing alone inside it, and that writes its
// lines so that they are read again as what they are.
//
// Out of the box the paragraph hands a lone image over as a node of its own,
// because the standard image is a block. Here images are inline, as Markdown
// has them (see useBlogEditorExtensions): an image may stand inside a line of
// text. A lone image outside a paragraph would then be invalid content, and
// the editor drops such a node at the next keystroke.
type ParagraphParser = NonNullable<typeof Paragraph.config.parseMarkdown>
type ParagraphRenderer = NonNullable<typeof Paragraph.config.renderMarkdown>
const parse = Paragraph.config.parseMarkdown as ParagraphParser
const render = Paragraph.config.renderMarkdown as ParagraphRenderer

// The start of a line that Markdown would take for a list, a heading or a rule.
const LOOKS_LIKE_BLOCK = /^([ \t]*)([-+](?=[ \t]|$)|#{1,6}(?=[ \t]|$)|-{2,}(?=[ \t]*$)|={1,}(?=[ \t]*$))/gm
const LOOKS_LIKE_NUMBERED = /^([ \t]*\d+)([.)])(?=[ \t]|$)/gm

// A bare address at the end of a line. The site makes a link of it, up to the
// next space, and would take a backslash for a part of the address.
const BARE_ADDRESS = /(?:https?:\/\/|www\.|@)/
const lineBreak = (word: string) => (BARE_ADDRESS.test(word) && !word.includes('](') ? `${word}  \n` : `${word}\\\n`)

// A colon before a word is a component for the site, `:D` as much as
// `:icon`: it would swallow the word. Inside a word, after a quotation mark or
// a slash it is not, code keeps its colons, and `:smile:` is a picture.
const CODE = /(`+[^`]*`+)/
const COMPONENT = /(?<![\p{L}\p{N}"'/:\\])(?!:[a-z\d_+-]+:)(?=:[a-z])|(?<=^[ \t]*)(?=:{2,}[a-z])/gimu
export const plainColons = (markdown: string) => markdown.split(CODE).map((part, at) => (at % 2 ? part : part.replace(COMPONENT, '\\'))).join('')

// A blank line someone wanted, as other programs write it.
const BLANK = '\u00A0'

/**
 * The lines of a paragraph as they belong into the file. A line break is a
 * backslash at the end of the line instead of the two spaces that come out of
 * the box: with those, two breaks in a row are an empty line, which starts a
 * new paragraph. And a line that begins with a dash or a number is no list.
 */
export function paragraphLines(markdown: string): string {
  return markdown
    .replace(/(?: {2}\n)+$/, '')
    .replace(/(\S*) {2}\n/g, (_, word: string) => lineBreak(word))
    .replace(LOOKS_LIKE_BLOCK, '$1\\$2')
    .replace(LOOKS_LIKE_NUMBERED, '$1\\$2')
}

export const imageParagraph = Paragraph.extend({
  parseMarkdown: (function (token, helpers) {
    const tokens = token.tokens ?? []
    if (tokens.length === 1 && tokens[0]?.type === 'image') {
      return helpers.createNode('paragraph', undefined, helpers.parseInline(tokens))
    }
    if (/^(?:&nbsp;|\u00A0)$/.test(token.raw?.trim() || token.text || '') || token.raw?.replace(/\n/g, '') === BLANK) {
      return helpers.createNode('paragraph', undefined, [helpers.createTextNode(BLANK)])
    }
    return parse.call(this, token, helpers)
  }) as ParagraphParser,

  renderMarkdown: (function (node, helpers, context) {
    if (node.content?.length === 1 && node.content[0]?.text === BLANK) return '&nbsp;'
    const markdown = plainColons(render.call(this, node, helpers, context))
    // A cell is one line; the table turns the breaks in it into `<br>` itself.
    return context.parentType === 'table' ? markdown : paragraphLines(markdown)
  }) as ParagraphRenderer
})
