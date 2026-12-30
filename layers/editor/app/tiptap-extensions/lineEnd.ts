import { Extension } from '@tiptap/core'

/**
 * The end of a line inside a paragraph is a space, as on the site. Kept as it
 * is, the editor would make a forced line break of it once one types there.
 * Two spaces or a backslash before it are such a break already.
 */
export const lineEnd = Extension.create({
  name: 'lineEnd',

  markdownTokenizer: {
    name: 'lineEnd',
    level: 'inline',
    start: src => src.search(/(?<!\\| {2})\n/),
    tokenize(src) {
      const match = /^ ?\n[ \t]*/.exec(src)
      return match ? { type: 'lineEnd', raw: match[0] } : undefined
    }
  },

  parseMarkdown: (_token, helpers) => helpers.createTextNode(' ')
})
