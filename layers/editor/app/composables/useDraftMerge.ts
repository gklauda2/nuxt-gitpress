import type { Ref } from 'vue'
import type { MergeChoice, MergeConflict } from '../../shared/utils/mergeDrafts'
import type { StoredFile } from './useContentFiles'

// Shortly after a commit GitHub can still answer with the version before it.
const PAUSES_MS = [0, 1500, 3000]

/**
 * Joins the draft on the screen with what somebody else saved in the meantime
 * (`shared/utils/mergeDrafts.ts`). What can only be meant one way is joined at
 * once; the places both changed are put to the writer (`MergeModal.vue`). The
 * outcome stands in the editor, unsaved.
 */
export function useDraftMerge<T extends { markdown: string, isDraft: boolean }>(options: {
  // Folder of the file: posts or pages
  dir: string
  draft: Ref<T>
  stored: Ref<StoredFile | null>
  // Reads a file as the editor does.
  read: (stem: string, raw: string) => T
  dirty: () => boolean
  // What was saved last, in the notation of the editor.
  saved: () => T
  // Puts a draft on the screen; `saved` is what the file says.
  adopt: (draft: T, saved?: T) => void
}) {
  const files = useContentFiles(options.dir)
  const { t } = useI18n()
  const toast = useToast()

  const conflicts = shallowRef<MergeConflict[]>([])
  // Joined is a copy from this browser, not what somebody else saved.
  const ofCopy = ref(false)
  let settle: ((choices?: MergeChoice[]) => void) | undefined
  let left = false

  /** The joined draft; nothing if the writer leaves the question open. */
  async function join(base: T | undefined, mine: T, theirs: T, copy = false): Promise<T | undefined> {
    const merge = mergeDrafts(base, mine, theirs, ['isDraft', 'postId' as keyof T])
    if (!merge.conflicts.length) return merge.result([])
    const choices = await new Promise<MergeChoice[] | undefined>((resolve) => {
      // One question at a time: an earlier one is left open.
      settle?.()
      const answer = (given?: MergeChoice[]) => {
        if (settle === answer) {
          settle = undefined
          conflicts.value = []
        }
        resolve(given)
      }
      settle = answer
      ofCopy.value = copy
      conflicts.value = merge.conflicts
    })
    return choices && !left ? merge.result(choices) : undefined
  }

  function joined() {
    toast.add({ id: 'merged', title: t('editor.merge.done'), description: t('editor.merge.doneHint'), color: 'info', icon: 'i-lucide-git-merge', duration: 12_000 })
  }

  /**
   * Brings the editor to the version that is saved now. `expected`: there is
   * known to be another one. A file somebody renamed is followed. Returns
   * whether there was something to deal with.
   */
  async function catchUp(expected = false): Promise<boolean> {
    const before = options.stored.value
    if (!before) return false
    let latest: StoredFile | null = null
    for (const pause of expected ? PAUSES_MS : [0]) {
      if (pause) await new Promise(resolve => setTimeout(resolve, pause))
      latest = await files.load(before.stem)
      if (latest?.sha !== before.sha) break
    }
    if (latest?.sha === before.sha) return false
    if (!latest) {
      const now = await files.follow(before.stem)
      // Gone, but where to is not known: nothing is changed here then.
      if (now === undefined) return false
      latest = now
    }
    if (left) return true
    if (!latest) {
      // Deleted. The text is not: it is now a draft that was never saved.
      options.stored.value = null
      options.adopt({ ...options.draft.value, isDraft: true }, {} as T)
      toast.add({ id: 'merged', title: t('editor.merge.gone'), description: t('editor.merge.goneHint'), color: 'warning', icon: 'i-lucide-file-x', duration: 0 })
      return true
    }

    const theirs = options.read(latest.stem, latest.raw)
    const changed = options.dirty()
    const draft = changed ? await join(options.saved(), options.draft.value, theirs) : theirs
    if (!draft || left) return true
    options.stored.value = latest
    options.adopt(draft, theirs)
    if (changed) joined()
    // Nothing of one's own to join, but what was asked for did not happen.
    else if (expected) toast.add({ id: 'merged', title: t('editor.merge.newer'), description: t('editor.merge.newerHint'), color: 'warning', icon: 'i-lucide-refresh-cw', duration: 12_000 })
    return true
  }

  /** Joins a copy, made from the version `sha` of the file `name`, into the one on the screen. Returns whether that happened. */
  async function joinCopy(copy: T, sha: string, name?: string): Promise<boolean> {
    let base: T | undefined
    if (sha === (options.stored.value?.sha ?? '')) base = options.saved()
    else {
      // Read under the name it had then: the name says the slug.
      const stem = name ?? options.stored.value?.stem ?? ''
      // Without that version the two are compared with each other alone.
      const [version] = await files.read([{ stem, sha }]).catch(() => [])
      base = version && options.read(stem, version.raw)
    }
    if (left) return false
    const draft = await join(base, copy, options.draft.value, true)
    if (!draft) return false
    options.adopt(draft)
    toast.add({ id: 'merged', title: t('editor.merge.done'), color: 'info', icon: 'i-lucide-git-merge', duration: 12_000 })
    return true
  }

  onBeforeUnmount(() => {
    left = true
    settle?.()
  })

  return reactive({
    conflicts,
    ofCopy,
    open: computed(() => conflicts.value.length > 0),
    apply: (choices: MergeChoice[]) => settle?.(choices),
    cancel: () => settle?.(),
    catchUp,
    joinCopy
  })
}

/** What the window for the decisions needs to know. */
export type DraftMerge = Pick<ReturnType<typeof useDraftMerge>, 'conflicts' | 'ofCopy' | 'open' | 'apply' | 'cancel'>
