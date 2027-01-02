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
  // The name of that file, which a later rename does not change; missing in
  // copies of earlier versions of the software.
  stem?: string
  draft: T
}

/** The part of `Storage` that is used here, so that a test can hand in its own. */
export type DraftStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> & Partial<Pick<Storage, 'key' | 'length'>>

const PREFIX = 'plainpress:draft:'
// From the time the software was called nuxt-gitpress.
const FORMER_PREFIX = 'gitpress:draft:'

/**
 * Brings copies written under the former name of the software along, so that
 * unsaved work is offered after the update as well. A window that was open
 * during the update goes on writing under the old name: where both exist, both
 * are kept, the old one like the copy of another window.
 */
export function adoptFormerDrafts(storage: DraftStorage) {
  try {
    const keys = Array.from({ length: storage.length ?? 0 }, (_, at) => storage.key?.(at))
    for (const key of keys) {
      if (!key?.startsWith(FORMER_PREFIX)) continue
      const text = storage.getItem(key)
      if (text === null) continue
      let now = PREFIX + key.slice(FORMER_PREFIX.length)
      const present = storage.getItem(now)
      // One name for it: that window goes on writing, and what it wrote last counts.
      if (present !== null && present !== text) now = windowDraftKey(now, 'former')
      if (present === text) storage.removeItem(key)
      else {
        // A full storage cannot hold it twice, even for a moment.
        storage.removeItem(key)
        try {
          storage.setItem(now, text)
        }
        catch {
          storage.setItem(key, text)
        }
      }
    }
  }
  catch {
    // A blocked storage has none.
  }
}

/** The name under which the copy of one post or page is kept. */
export const localDraftKey = (kind: string, language: string, stem: string) => `${PREFIX}${kind}:${language}:${stem}`

/**
 * A name of its own for the copy of one window. All windows of a browser share
 * the name above; where one of them took over the editing from another, the
 * text of both is kept.
 */
export const windowDraftKey = (key: string, window: string) => `${key}@${window}`

/** The name of a copy and those of single windows beside it, as far as they are in use. */
export function localDraftKeys(storage: DraftStorage, key: string): string[] {
  const keys = [key]
  try {
    for (let at = 0; at < (storage.length ?? 0); at++) {
      const name = storage.key?.(at)
      if (name?.startsWith(`${key}@`)) keys.push(name)
    }
  }
  catch {
    // A blocked storage has none.
  }
  return keys
}

/** The copies of saved posts or pages that are not among `stems` any more: renamed or deleted since. */
export function strayLocalDrafts(storage: DraftStorage, kind: string, language: string, stems: readonly string[]): { key: string, stem: string, rest: string }[] {
  const prefix = localDraftKey(kind, language, '')
  const found = []
  try {
    for (let at = 0; at < (storage.length ?? 0); at++) {
      const key = storage.key?.(at)
      if (!key?.startsWith(prefix)) continue
      const rest = key.slice(prefix.length)
      const stem = rest.split('@')[0] ?? ''
      // One without a version is of something that was never saved.
      if (!stems.includes(stem) && readLocalDraft(storage, key)?.base) found.push({ key, stem, rest })
    }
  }
  catch {
    // A blocked storage has none.
  }
  return found
}

/** Puts a copy under another name. `unsaved`: what it was based on is gone. */
export function moveLocalDraft(storage: DraftStorage, from: string, to: string, unsaved = false) {
  const entry = readLocalDraft(storage, from)
  if (!entry) return
  if (writeLocalDraft(storage, to, entry.draft, entry.savedAt, unsaved ? '' : entry.base, unsaved ? undefined : entry.stem)) removeLocalDraft(storage, from)
}

/** What the storage says under a name, to see whether it is still the same. */
export function rawLocalDraft(storage: DraftStorage, key: string): string | null {
  try {
    return storage.getItem(key)
  }
  catch {
    return null
  }
}

/** The copy kept under a key; nothing if there is none or it cannot be read. */
export function readLocalDraft<T>(storage: DraftStorage, key: string): LocalDraft<T> | undefined {
  try {
    const raw = storage.getItem(key)
    if (!raw) return undefined
    const entry = JSON.parse(raw) as Partial<LocalDraft<T>>
    if (typeof entry?.savedAt !== 'number' || entry.draft === undefined || entry.draft === null) return undefined
    return { savedAt: entry.savedAt, base: typeof entry.base === 'string' ? entry.base : '', ...(typeof entry.stem === 'string' ? { stem: entry.stem } : {}), draft: entry.draft }
  }
  catch {
    return undefined
  }
}

/** Keeps a copy. A full or blocked storage is no reason to disturb the writing: it says `false`. */
export function writeLocalDraft<T>(storage: DraftStorage, key: string, draft: T, now: number, base = '', stem?: string): boolean {
  try {
    storage.setItem(key, JSON.stringify({ savedAt: now, base, stem, draft } satisfies LocalDraft<T>))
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
