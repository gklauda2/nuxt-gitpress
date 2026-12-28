// Unsaved work, kept in the browser
//
// Saving is a commit, and nothing is written by itself. Between two saves a
// long text exists only in the page: a crash of the browser, a closed tab or a
// session that ran out would take it along. So the editor screens keep a copy
// of the draft in the storage of the browser while it differs from what was
// saved, and offer it when the same post or page is opened again.
//
// The copy is the whole draft (title, categories, text and so on), not only
// the text. It never leaves the browser and is removed as soon as the draft is
// saved or equals the saved state again.

/** What the storage holds for one post or page. */
export interface LocalDraft<T> {
  // When the copy was written, in milliseconds.
  savedAt: number
  // The version of the file the draft was based on (its checksum); empty for
  // one that was never saved. A copy of an older version must say so before
  // it is put on top of a newer one.
  base: string
  draft: T
}

/** The part of `Storage` that is used here, so that a test can hand in its own. */
export type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const PREFIX = 'gitpress:draft:'

/** The name under which the copy of one post or page is kept. */
export const localDraftKey = (kind: string, language: string, stem: string) => `${PREFIX}${kind}:${language}:${stem}`

/** The copy kept under a key; nothing if there is none or it cannot be read. */
export function readLocalDraft<T>(storage: DraftStorage, key: string): LocalDraft<T> | undefined {
  try {
    const raw = storage.getItem(key)
    if (!raw) return undefined
    const entry = JSON.parse(raw) as Partial<LocalDraft<T>>
    if (typeof entry?.savedAt !== 'number' || entry.draft === undefined || entry.draft === null) return undefined
    return { savedAt: entry.savedAt, base: typeof entry.base === 'string' ? entry.base : '', draft: entry.draft }
  }
  catch {
    return undefined
  }
}

/** Keeps a copy. A full or blocked storage is no reason to disturb the writing: it says `false`. */
export function writeLocalDraft<T>(storage: DraftStorage, key: string, draft: T, now: number, base = ''): boolean {
  try {
    storage.setItem(key, JSON.stringify({ savedAt: now, base, draft } satisfies LocalDraft<T>))
    return true
  }
  catch {
    return false
  }
}

/** The storage of the browser; nothing where it is switched off or blocked. */
export function browserDraftStorage(): DraftStorage | undefined {
  try {
    return globalThis.localStorage ?? undefined
  }
  catch {
    return undefined
  }
}

export function removeLocalDraft(storage: DraftStorage, key: string) {
  try {
    storage.removeItem(key)
  }
  catch {
    // A storage that cannot be written to holds nothing to remove.
  }
}
