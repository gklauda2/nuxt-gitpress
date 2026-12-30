import { OrderedList } from '@tiptap/extension-list'

// Ordered list — markers deliberately numeric ONLY (`1.` / `2)` …). Taken over from docu.
//
// Out of the box @tiptap/extension-list also recognises alphabetic and Roman
// markers. That destroys abbreviations at the start of a paragraph (German
// ones in particular) on loading and saving, because marked cuts off the first
// character while lexing a paragraph before it calls the `start` callbacks:
//   - "Ggf. …" → the rest "gf." matches the alpha marker → the paragraph becomes "G" + list "gf."
//   - "bzw."/"usw."/"Max." → likewise
//   - "Nr."/"Hr."/"Ab." → the whole paragraph becomes the list "1."
//
// Therefore only `\d+` counts as a marker: only lines that start with a digit
// open a list; everything else stays running text.
const NUMERIC_ORDERED_LINE = /^(\s*)\d+[.)]\s+/

// `markdownTokenizer` is a config field added by @tiptap/markdown; the type is
// derived from it so that the signatures of start/tokenize match exactly.
type OrderedListTokenizer = NonNullable<typeof OrderedList.config.markdownTokenizer>
const base = OrderedList.config.markdownTokenizer as OrderedListTokenizer

export const numericOrderedList = OrderedList.extend({
  markdownTokenizer: {
    name: base.name,
    level: base.level,
    // Asked in the middle of a paragraph, where a list might begin. For the
    // same reason as above the answer is never: "23. May" is asked as "3. May"
    // and "(1) source" as "1) source", and would lose what stands before. A
    // list right below a line of text is found all the same, by marked itself.
    start: () => -1,
    tokenize: (src, tokens, lexer) => {
      const lineEnd = src.indexOf('\n')
      const firstLine = lineEnd === -1 ? src : src.slice(0, lineEnd)
      if (!NUMERIC_ORDERED_LINE.test(firstLine)) return undefined
      return base.tokenize(src, tokens, lexer)
    }
  } satisfies OrderedListTokenizer
})
