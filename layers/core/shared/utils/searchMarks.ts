// What a search found, marked as HTML for the search window: text with the
// found words in `<mark>` and nothing else in it. Everything from a page is
// escaped here, whatever it came as.

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

/** The plain text of an excerpt as the index gives it: escaped, the hits in `<mark>`. */
export function plainExcerpt(html: string): string {
  return html
    .replace(/<\/?mark>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, '\'')
    .replace(/&amp;/g, '&')
}

// Accents and capitals do not count, as in the index.
const bare = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const WORD = /([\p{L}\p{N}\p{M}]+)/u
const wordsOf = (term: string) => term.split(WORD).filter((_, at) => at % 2).map(bare)

/** A word with its beginning marked as far as it was typed; nothing if it begins otherwise. */
function markedWord(word: string, wanted: readonly string[]): string | undefined {
  const typed = wanted.filter(part => bare(word).startsWith(part)).sort((a, b) => b.length - a.length)[0]
  if (!typed) return undefined
  const letters = [...word]
  let end = 0
  while (end < letters.length && bare(letters.slice(0, end).join('')).length < typed.length) end++
  // An accent of its own belongs to the letter before it.
  while (end < letters.length && /\p{M}/u.test(letters[end]!)) end++
  return `<mark>${escape(letters.slice(0, end).join(''))}</mark>${escape(letters.slice(end).join(''))}`
}

/**
 * The same excerpt with marks. Marked is what was typed; the whole word only
 * where the search found it by its stem and not by these letters.
 */
export function markedExcerpt(html: string, term: string): string {
  const wanted = wordsOf(term)
  return html
    .split(/<mark>(.*?)<\/mark>/s)
    .map((part, at) => {
      const text = plainExcerpt(part)
      if (at % 2 === 0) return escape(text)
      const words = text.split(WORD)
      if (!words.some((word, index) => index % 2 && markedWord(word, wanted))) return `<mark>${escape(text)}</mark>`
      return words.map((word, index) => (index % 2 && markedWord(word, wanted)) || escape(word)).join('')
    })
    .join('')
}

/** A title, marked in the same way where a word begins as the search does. */
export function markedTitle(title: string, term: string): string {
  const wanted = wordsOf(term)
  return title.split(WORD).map((part, at) => (at % 2 && markedWord(part, wanted)) || escape(part)).join('')
}
