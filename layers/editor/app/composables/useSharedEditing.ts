import type { Ref } from 'vue'
import type { StoredFile } from './useContentFiles'

/** What the joining needs of the session of the screen. */
export interface AdoptingSession<T> {
  dirty: Readonly<Ref<boolean>>
  saved: () => T
  adopt: (draft: T, file?: T) => void
}

/**
 * What the screens for a post and for a page do about others who write as
 * well: the notice while somebody else has the file open (`useEditingLock`),
 * and joining both versions where they saved first (`useDraftMerge`).
 * `options` belongs into `useDraftSession`, which is made after this one.
 */
export function useSharedEditing<T extends { markdown: string, isDraft: boolean }>(shared: {
  dir: string
  draft: Ref<T>
  stored: Ref<StoredFile | null>
  read: (stem: string, raw: string) => T
  session: () => AdoptingSession<T>
}) {
  const { t } = useI18n()
  const { filePath } = useContentFiles(shared.dir)

  const merge = useDraftMerge<T>({
    dir: shared.dir,
    draft: shared.draft,
    stored: shared.stored,
    read: shared.read,
    dirty: () => shared.session().dirty.value,
    saved: () => shared.session().saved(),
    adopt: (draft, file) => shared.session().adopt(draft, file)
  })
  const lock = useEditingLock({
    file: () => shared.stored.value ? filePath(shared.stored.value.stem) : undefined,
    gained: async () => {
      await merge.catchUp()
    }
  })

  return {
    lock,
    merge,
    /** Why nothing can be saved now, as a text. */
    objection: () => lock.blocked ? t('editor.lock.noSaving') : merge.open ? t('editor.merge.open') : undefined,
    options: {
      onConflict: () => merge.catchUp(true),
      baseStem: () => shared.stored.value?.stem,
      joinCopy: (copy: T, base: string, stem?: string) => merge.joinCopy(copy, base, stem),
      lockedOut: () => lock.blocked
    }
  }
}
