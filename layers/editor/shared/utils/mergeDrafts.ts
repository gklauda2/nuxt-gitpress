import { diffArrays } from 'diff'

// Joins two versions of a post or a page that were both made from the same
// one: mine, which is not saved yet, and theirs, which was saved meanwhile.
// What only one of them changed is taken over. Where both changed the same
// place differently, a person decides.

/** A place both changed. `both`: the two can stand one after the other. */
export interface MergeConflict {
  // Name of the field; `markdown` for a passage of the text.
  field: string
  base: string
  mine: string
  theirs: string
  both: boolean
}

export type MergeChoice = 'mine' | 'theirs' | 'both'

type Piece = string | MergeConflict

export interface Merge<T> {
  conflicts: MergeConflict[]
  /** The joined draft, with one choice per conflict. */
  result: (choices: MergeChoice[]) => T
}

interface Change { from: number, to: number, tokens: string[] }

// Beyond this the comparison gives up, and everything between counts as changed.
const TIMEOUT_MS = 1000

/** What `after` changed of `before`: ranges of `before` with what stands there instead. */
function changesOf(before: string[], after: string[]): Change[] {
  const parts = diffArrays(before, after, { timeout: TIMEOUT_MS })
  if (!parts) return [{ from: 0, to: before.length, tokens: after }]
  const changes: Change[] = []
  let at = 0
  let open: Change | undefined
  for (const part of parts) {
    if (!part.added && !part.removed) {
      at += part.value.length
      open = undefined
      continue
    }
    if (!open) changes.push(open = { from: at, to: at, tokens: [] })
    if (part.added) open.tokens.push(...part.value)
    else open.to = at += part.value.length
  }
  return changes
}

/** What one side has in place of `from`–`to` of the base. */
function sideOf(base: string[], changes: Change[], from: number, to: number): string {
  let text = ''
  let at = from
  for (const change of changes) {
    text += base.slice(at, change.from).join('') + change.tokens.join('')
    at = change.to
  }
  return text + base.slice(at, to).join('')
}

function mergeTokens(base: string[], mine: string[], theirs: string[]): Array<string | { base: string, mine: string, theirs: string }> {
  const queues = { mine: changesOf(base, mine), theirs: changesOf(base, theirs) }
  const pieces: Array<string | { base: string, mine: string, theirs: string }> = []
  let at = 0
  while (queues.mine.length || queues.theirs.length) {
    const from = Math.min(queues.mine[0]?.from ?? Infinity, queues.theirs[0]?.from ?? Infinity)
    let to = from
    const taken: Record<'mine' | 'theirs', Change[]> = { mine: [], theirs: [] }
    // Changes that touch belong to one place.
    for (let grown = true; grown;) {
      grown = false
      for (const side of ['mine', 'theirs'] as const) {
        while (queues[side][0] && queues[side][0].from <= to) {
          const change = queues[side].shift()!
          taken[side].push(change)
          to = Math.max(to, change.to)
          grown = true
        }
      }
    }
    pieces.push(base.slice(at, from).join(''))
    at = to
    const before = base.slice(from, to).join('')
    const own = sideOf(base, taken.mine, from, to)
    const other = sideOf(base, taken.theirs, from, to)
    if (own === other || other === before) pieces.push(own)
    else if (own === before) pieces.push(other)
    else pieces.push({ base: before, mine: own, theirs: other })
  }
  pieces.push(base.slice(at).join(''))
  return pieces
}

const lines = (text: string) => text.match(/[^\n]*\n|[^\n]+$/g) ?? []
const sentences = (text: string) => Array.from(new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(text), part => part.segment)
/** What two texts share, line by line: the base where the real one is not known. */
const shared = (one: string[], two: string[]) => (diffArrays(one, two, { timeout: TIMEOUT_MS }) ?? []).filter(part => !part.added && !part.removed).flatMap(part => part.value)

/** Joins the text. A paragraph is one line of Markdown, so a line both changed is looked at once more, sentence by sentence. */
export function mergeTexts(base: string | undefined, mine: string, theirs: string): Piece[] {
  const tidy = (text: string) => `${text.replace(/\r\n/g, '\n').replace(/\n+$/, '')}\n`
  const own = lines(tidy(mine))
  const other = lines(tidy(theirs))
  // Inside a block of code, or around its fence, two versions in a row would
  // be one broken block.
  let fences = 0
  const fencesIn = (text: string) => text.match(/^ {0,3}(?:`{3}|~{3})/gm)?.length ?? 0
  return mergeTokens(base === undefined ? shared(own, other) : lines(tidy(base)), own, other).flatMap((piece): Piece[] => {
    if (typeof piece === 'string') {
      fences += fencesIn(piece)
      return piece ? [piece] : []
    }
    const both = fences % 2 === 0 && !fencesIn(piece.mine) && !fencesIn(piece.theirs)
    fences += fencesIn(piece.mine)
    const closer = piece.base.trim() ? mergeTokens(sentences(piece.base), sentences(piece.mine), sentences(piece.theirs)) : [piece]
    if (closer.every(part => typeof part === 'string')) return [closer.join('')]
    return [{ field: 'markdown', ...piece, both }]
  })
}

/** Names both lists keep or one of them added, without what one of them took out. */
function mergeLists(base: string[] | undefined, mine: string[], theirs: string[]): string[] {
  const same = (one: string[], two?: string[]) => JSON.stringify(one) === JSON.stringify(two)
  // Only one side changed something, and be it the order.
  if (same(mine, base)) return theirs
  if (same(theirs, base)) return mine
  const gone = (base ?? []).filter(name => !mine.includes(name) || !theirs.includes(name))
  return [...new Set([...mine, ...theirs])].filter(name => !gone.includes(name))
}

// Items of a list, rows of a table, lines of a quote: they go on without a blank line.
const CONTINUES = /^\s*(?:[-*+] |\d+[.)] |\||>)/

/** One passage behind the other, as paragraphs of their own. */
function oneAfterTheOther(first: string, second: string): string {
  if (!first.trim() || !second.trim()) return first.trim() ? first : second
  const end = /\n*$/.exec(second)![0]
  const before = first.replace(/\n+$/, '')
  const after = second.replace(/^\n+/, '').replace(/\n+$/, '')
  const goesOn = CONTINUES.test(before.slice(before.lastIndexOf('\n') + 1)) && CONTINUES.test(after)
  return `${before}${goesOn ? '\n' : '\n\n'}${after}${end}`
}

/**
 * Joins two drafts. `theirFields` always go by what is saved: whether a post
 * is online is not decided by a merge. Without a `base` only what both share is
 * taken for unchanged.
 */
export function mergeDrafts<T extends { markdown: string }>(base: T | undefined, mine: T, theirs: T, theirFields: readonly (keyof T)[] = []): Merge<T> {
  const conflicts: MergeConflict[] = []
  const merged = JSON.parse(JSON.stringify(mine)) as T
  for (const field of Object.keys(theirs) as Array<keyof T & string>) {
    if (field === 'markdown') continue
    const [before, own, other] = [base?.[field], mine[field], theirs[field]]
    if (theirFields.includes(field)) merged[field] = other
    else if (Array.isArray(other) && Array.isArray(own)) merged[field] = mergeLists(before as string[] | undefined, own, other) as T[typeof field]
    else if (own === other || other === before) continue
    else if (own === undefined || (base && (own === before || typeof other !== 'string'))) merged[field] = other
    else if (typeof other !== 'string') continue
    else conflicts.push({ field, base: String(before ?? ''), mine: String(own ?? ''), theirs: other, both: false })
  }
  const pieces = mergeTexts(base?.markdown, mine.markdown, theirs.markdown)
  const places = pieces.filter(piece => typeof piece !== 'string')
  const fields = [...conflicts]
  conflicts.push(...places)

  return {
    conflicts,
    result(choices) {
      const draft = JSON.parse(JSON.stringify(merged)) as T
      fields.forEach((conflict, at) => {
        draft[conflict.field as keyof T] = (choices[at] === 'theirs' ? conflict.theirs : conflict.mine) as T[keyof T]
      })
      let at = fields.length
      const text = pieces.map((piece) => {
        if (typeof piece === 'string') return piece
        const choice = choices[at++]
        return choice === 'both' ? oneAfterTheOther(piece.theirs, piece.mine) : choice === 'theirs' ? piece.theirs : piece.mine
      }).join('')
      draft.markdown = text.replace(/\n+$/, '') + (/\n*$/.exec(mine.markdown)![0])
      return draft
    }
  }
}
