import { diffArrays, diffLines } from 'diff'

// Compares two versions of a text for people: passages that stayed, and
// within a passage that changed, the words that went and the words that came.

export interface DiffPart {
  kind: 'same' | 'removed' | 'added'
  text: string
}

/** A passage of whole lines: unchanged, or with the words that differ. */
export interface DiffBlock {
  changed: boolean
  parts: DiffPart[]
}

// A comparison that takes longer than this gives up on detail: the passage is
// then shown as a whole, once as it was and once as it is.
const TIMEOUT_MS = 500
// Below this share of common text, marking single words is only confetti.
const ALIKE = 0.3

/** Words, spaces and punctuation, in every script: Japanese has no spaces to split at. */
function words(text: string): string[] {
  return Array.from(new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text), part => part.segment)
}

function replaced(before: string, after: string): DiffPart[] {
  const parts: DiffPart[] = [{ kind: 'removed', text: before }, { kind: 'added', text: after }]
  return parts.filter(part => part.text)
}

/** Word by word. Changes with only a space between them count as one. */
export function compareWords(before: string, after: string): DiffPart[] {
  if (before === after) return before ? [{ kind: 'same', text: before }] : []
  if (!before || !after) return replaced(before, after)
  const changes = diffArrays(words(before), words(after), { timeout: TIMEOUT_MS })
  if (!changes) return replaced(before, after)

  const parts: DiffPart[] = []
  let removed = ''
  let added = ''
  let common = 0
  const flush = () => {
    parts.push(...replaced(removed, added))
    removed = added = ''
  }
  changes.forEach((change, index) => {
    const text = change.value.join('')
    if (change.removed) removed += text
    else if (change.added) added += text
    else if (!text.trim() && !text.includes('\n') && (removed || added) && index < changes.length - 1) {
      removed += text
      added += text
    }
    else {
      flush()
      parts.push({ kind: 'same', text })
      common += text.trim().length
    }
  })
  flush()
  return common < ALIKE * Math.min(before.length, after.length) ? replaced(before, after) : parts
}

/** Line by line, and word by word where lines changed. */
export function compareTexts(before: string, after: string): DiffBlock[] {
  // The end of the last line is no change of the text, nor is the kind of line end.
  const tidy = (text: string) => text.replace(/\r\n/g, '\n').replace(/\n*$/, text.trim() ? '\n' : '')
  const from = tidy(before)
  const to = tidy(after)
  const changes = diffLines(from, to, { timeout: TIMEOUT_MS })
  if (!changes) return [{ changed: true, parts: replaced(from, to) }]

  const blocks: DiffBlock[] = []
  let removed = ''
  let added = ''
  const flush = () => {
    if (removed || added) blocks.push({ changed: true, parts: compareWords(removed, added) })
    removed = added = ''
  }
  for (const change of changes) {
    if (change.removed) removed += change.value
    else if (change.added) added += change.value
    else {
      flush()
      blocks.push({ changed: false, parts: [{ kind: 'same', text: change.value }] })
    }
  }
  flush()
  return blocks
}
