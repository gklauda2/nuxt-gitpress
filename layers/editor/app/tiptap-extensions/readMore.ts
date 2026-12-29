import { Node } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    readMore: {
      insertReadMore: () => ReturnType
    }
  }
}

export const READ_MORE_MARKER = '<!--more-->'

export interface ReadMoreOptions {
  /** Label of the boundary in the editor, in the language of the interface. */
  label: string
  /** The language of the label; the text around it may be in another one. */
  language?: string
}

// Excerpt boundary: the home page shows a post up to this point.
// In the file this is the comment `<!--more-->`, as usual in WordPress.
// Without a node of its own it would be lost when loading into the visual
// editor, because an HTML comment has no place in the document there.
export const readMore = Node.create<ReadMoreOptions>({
  name: 'readMore',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  addOptions() {
    return { label: 'Read more from here' }
  },

  parseHTML() {
    return [{ tag: 'div[data-read-more]' }]
  },

  renderHTML() {
    return ['div', { 'data-read-more': '', 'class': 'read-more-marker', 'lang': this.options.language }, this.options.label]
  },

  addCommands() {
    return {
      insertReadMore: () => ({ commands }) => commands.insertContent({ type: this.name })
    }
  },

  markdownTokenizer: {
    name: 'readMore',
    level: 'block',

    // Only a marker on a line of its own is the boundary. One that is quoted
    // inside a sentence (as code, say) stays text: taken for the boundary, it
    // would tear the paragraph apart as soon as the post is opened.
    start(src) {
      const match = /(^|\n) {0,3}<!--\s*more\s*-->[ \t]*(\n|$)/.exec(src)
      return match ? match.index + match[1]!.length : -1
    },

    tokenize(src) {
      const match = /^ {0,3}<!--\s*more\s*-->[ \t]*(?:\n+|$)/.exec(src)
      if (!match) return undefined
      return { type: 'readMore', raw: match[0] }
    }
  },

  parseMarkdown: () => ({ type: 'readMore' }),

  renderMarkdown: () => READ_MORE_MARKER
})
