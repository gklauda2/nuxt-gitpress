import type { StoredFile } from './useContentFiles'

/**
 * Copies of unsaved work (`shared/utils/localDraft.ts`) lie under the name of
 * their file. Somebody else may rename or delete that file before the writer
 * comes back: then nobody would ask for the copy any more. It is taken along
 * to the new name, or offered with the next new post or page.
 */
export function useStrayCopies(kind: 'post' | 'page', dir: string) {
  const files = useContentFiles(dir)
  const editing = useEditingLanguage()
  const keyOf = (stem: string) => localDraftKey(kind, editing.code, stem)

  /** Where the file of that name went; `null` if it was deleted, `undefined` if that is not known. */
  async function settle(stem: string, stems: readonly string[]): Promise<StoredFile | null | undefined> {
    const storage = browserDraftStorage()
    const now = await files.follow(stem)
    if (now === undefined || !storage) return now
    for (const copy of strayLocalDrafts(storage, kind, editing.code, stems).filter(copy => copy.stem === stem)) {
      moveLocalDraft(storage, copy.key, windowDraftKey(keyOf(now?.stem ?? 'new'), copy.rest), !now)
    }
    return now
  }

  /** For a list: `stems` are all files there are. Asks GitHub only where there is such a copy. */
  async function gather(stems: readonly string[]) {
    const storage = browserDraftStorage()
    if (!storage || !files.canSave.value) return
    const names = new Set(strayLocalDrafts(storage, kind, editing.code, stems).map(copy => copy.stem))
    for (const stem of names) await settle(stem, stems).catch(() => {})
  }

  /** For an address nothing is under any more: the name the file has now. */
  async function follow(stem: string): Promise<string | undefined> {
    if (!files.canSave.value) return undefined
    return (await settle(stem, []).catch(() => undefined))?.stem
  }

  /** Whoever deletes it does not want its copies back either. */
  function drop(stem: string) {
    const storage = browserDraftStorage()
    if (storage) for (const key of localDraftKeys(storage, keyOf(stem))) removeLocalDraft(storage, key)
  }

  return { gather, follow, drop }
}
