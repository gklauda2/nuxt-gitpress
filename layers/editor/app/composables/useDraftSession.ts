import type { Ref } from 'vue'
import type { DraftStorage, LocalDraft } from '../../shared/utils/localDraft'
import { useEventListener, watchDebounced } from '@vueuse/core'

/**
 * What the editor screens for a post and for a page share around their draft:
 * knowing whether it is unsaved, saving it on request (button or Ctrl+S) with
 * a message about the outcome, and not letting unsaved work go without a word.
 * Nothing is ever written to the blog by itself; saving is a commit. A screen
 * that names a `storageKey` keeps a copy of unsaved work in the browser and
 * offers it when it is opened again (`shared/utils/localDraft.ts`).
 */
export function useDraftSession<T>(options: {
  draft: Ref<T>
  canSave: Ref<boolean>
  // The objection that keeps the draft from being saved, as a text.
  problem: () => string | undefined
  // Writes the snapshot. Throws with a message for the person at the screen.
  save: (snapshot: T) => Promise<void>
  // Whether the site shows what is being saved, now or before. If not, it is
  // not built again, and the message says so. Without an answer it is.
  visible?: (snapshot: T, before: T) => boolean
  // Under which name unsaved work is kept in the browser; without one it is not kept.
  storageKey?: () => string
  // The version of the file the draft is based on, so that a copy knows its own.
  baseVersion?: () => string
  // Lets the screen adjust a copy before it replaces the draft.
  adoptCopy?: (kept: T) => T
  // Somebody else saved the file in the meantime. Returns whether that was
  // dealt with; otherwise the save failed.
  onConflict?: () => Promise<boolean>
  // The name of the saved file.
  baseStem?: () => string | undefined
  // Joins a copy, made from the version `base` of the file `stem`, with the draft. Returns whether that happened.
  joinCopy?: (kept: T, base: string, stem?: string) => Promise<boolean>
  // Somebody else is writing here: there is no saving, and nothing to ask about when leaving.
  lockedOut?: () => boolean
}) {
  const { t, locale } = useI18n()
  const toast = useToast()
  const readOnlyHint = useReadOnlyHint()
  const { demo } = useEditorSession()
  const { afterSaving, mayPublish } = usePublishRights()

  // Unsaved is whatever differs from the state last loaded or saved.
  const savedState = ref(JSON.stringify(options.draft.value))
  const dirty = computed(() => JSON.stringify(options.draft.value) !== savedState.value)
  const saving = ref(false)

  // What stands in the way of writing at all, whether something changed or not.
  const blocked = computed(() => (!options.canSave.value && !demo) || Boolean(options.problem()))
  const blockedHint = computed(() => (!demo && readOnlyHint.value) || options.problem() || undefined)
  const saveHint = computed(() => {
    if (blockedHint.value) return blockedHint.value
    if (!dirty.value) return t('editor.post.saveHints.clean')
    if (demo) return t('editor.demo.hint')
    return t(mayPublish.value ? 'editor.post.saveHints.commit' : 'editor.post.saveHints.save')
  })
  const saveDisabled = computed(() => blocked.value || !dirty.value)

  const publishDialog = usePublishDialog()

  /** `change` is what this save decides besides: it can be all there is to save. */
  async function save(change?: Partial<T>) {
    if (saving.value || blocked.value || (!change && !dirty.value)) return
    // The button works as it would, up to the point where something is written.
    if (demo) {
      toast.add({ id: 'demo', title: t('editor.demo.notSaved'), description: t('editor.demo.hint'), color: 'info', icon: 'i-lucide-flask-conical' })
      return
    }
    // A click on Publish alone does not settle a copy nobody has looked at.
    const settlesCopy = !unanswered || dirty.value
    saving.value = true
    // What is typed while saving counts as unsaved again afterwards.
    const snapshot: T = { ...JSON.parse(JSON.stringify(options.draft.value)), ...change }
    const rebuilds = options.visible?.(snapshot, JSON.parse(savedState.value)) ?? true
    try {
      await options.save(snapshot)
      if (change) Object.assign(options.draft.value as object, change)
      savedState.value = JSON.stringify(snapshot)
      // What was saved needs no copy. The name may have changed with the save
      // (a new slug), so the copy goes by the name it was written under.
      // An older copy that still waited for an answer is settled with it.
      if (settlesCopy) forgetCopy()
      if (settlesCopy && dirty.value) keep()
      // Where a dialog follows the change, it says this itself.
      if (publishDialog.value === undefined) toast.add({ id: 'saved', title: t('editor.post.saved'), description: afterSaving(rebuilds), color: 'success', icon: 'i-lucide-check' })
    } catch (error) {
      if (error instanceof ConflictError && await options.onConflict?.().catch(() => false)) return
      toast.add({
        title: t('editor.post.notSaved'),
        description: error instanceof Error ? error.message : t('editor.common.unknownError'),
        color: 'error',
        icon: 'i-lucide-triangle-alert',
        duration: 0
      })
    } finally {
      saving.value = false
    }
  }

  // What the editor does to a text on its own while it opens (an empty
  // paragraph after a closing quote or code block, a different line end) is no
  // change of the writer: until the first input it counts as the saved state,
  // so that an untouched post is not "unsaved".
  let stopBaseline: (() => void) | undefined
  function startBaseline() {
    stopBaseline ??= watch(() => JSON.stringify(options.draft.value), (state) => {
      savedState.value = state
    }, { flush: 'sync' })
  }
  function touch() {
    stopBaseline?.()
    stopBaseline = undefined
  }
  startBaseline()

  /** The saved state as the editor writes it, which can differ from the file in its notation. */
  const saved = () => JSON.parse(savedState.value) as T

  /** Puts another draft on the screen. `file` is what the file says, if that is another one as well. */
  function adopt(draft: T, file?: T) {
    touch()
    options.draft.value = draft
    if (!file) return
    savedState.value = JSON.stringify(file)
    if (offer) toast.update(offer.id, { description: offer.describe() })
    if (!dirty.value) startBaseline()
  }

  // A screen reader or voice control clicks without a key or a pointer.
  for (const name of ['keydown', 'pointerdown', 'click', 'beforeinput', 'paste', 'drop'] as const) {
    useEventListener(window, name, touch, { capture: true, passive: true })
  }

  // --- the copy in the browser ----------------------------------------------
  // What this window wrote, or what was settled in it, by name. Only that is
  // ever removed: another window may have put its own text there since.
  const written = new Map<string, string>()
  // The older copies found when the screen opened; the first one is on offer.
  let found: Array<{ key: string, raw: string, entry: LocalDraft<T> }> = []
  let offer: { id: string, key: string, describe: () => string } | undefined
  let offers = 0
  // The usual name still holds an older copy nobody has decided about, also
  // after its notice was swiped away, until something else takes its place.
  let unanswered = false

  // As long as that copy is on offer, it is not written over.
  const waits = () => offer !== undefined && offer.key === options.storageKey?.()

  function drop(storage: DraftStorage, key: string) {
    if (written.has(key) && rawLocalDraft(storage, key) === written.get(key)) removeLocalDraft(storage, key)
    written.delete(key)
  }

  /** Returns whether there is a copy now. */
  function keep(): boolean {
    const storage = browserDraftStorage()
    const shared = options.storageKey?.()
    if (!storage || !shared) return false
    const own = windowDraftKey(shared, WINDOW_ID)
    // Whoever took over may be another window of this browser, and keeps its
    // copy under the shared name.
    const aside = options.lockedOut?.() ?? false
    const key = aside ? own : shared
    if (!aside && waits()) return false
    if (!aside) unanswered = false
    if (!writeLocalDraft(storage, key, options.draft.value, Date.now(), options.baseVersion?.() ?? '', options.baseStem?.())) return false
    written.set(key, rawLocalDraft(storage, key) ?? '')
    if (!aside) drop(storage, own)
    else if (!unanswered) drop(storage, shared)
    return true
  }

  function forgetCopy() {
    const storage = browserDraftStorage()
    if (storage) for (const key of [...written.keys()]) drop(storage, key)
    unanswered = false
    if (waits()) nextOffer()
  }

  /** Takes the notice away and shows the next copy, if there is one. */
  function nextOffer() {
    if (offer) toast.remove(offer.id)
    offer = undefined
    found.shift()
    showOffer()
  }

  function showOffer() {
    const copy = found[0]
    if (!copy) return
    const { key, raw, entry } = copy
    const date = new Date(entry.savedAt).toLocaleString(locale.value)
    // A copy of an older version would undo what was saved since. Asked anew
    // every time: a newer version can arrive while the copy is on offer.
    const outdated = () => entry.base !== (options.baseVersion?.() ?? '')
    const describe = () => t(outdated() ? 'editor.post.restore.outdated' : 'editor.post.restore.description', { date })
    const id = `draft-restore-${++offers}`
    let restoring = false
    offer = { id, key, describe }
    toast.add({
      id,
      title: t('editor.post.restore.title'),
      description: describe(),
      icon: 'i-lucide-history',
      color: 'warning',
      // A decision, not a notice: it stays until it is answered.
      duration: Infinity,
      progress: false,
      close: false,
      // Swiped away or pushed out: the copy stays where it is, and what is
      // written from here on is kept again.
      'onUpdate:open': (open: boolean) => {
        if (!open && offer?.id === id) nextOffer()
      },
      actions: [{
        label: t('editor.post.restore.restore'),
        color: 'primary',
        // It can lead to a question, and that can be left open.
        closeOnClick: false,
        onClick: async () => {
          if (restoring) return
          restoring = true
          try {
            const kept = options.adoptCopy ? options.adoptCopy(entry.draft) : entry.draft
            // What is on the screen and not saved has to be joined as well.
            if ((!outdated() && !dirty.value) || !options.joinCopy) adopt(kept)
            else if (!await options.joinCopy(kept, entry.base, entry.stem)) return
            if (offer?.id !== id) return
            written.set(key, raw)
            if (waits()) unanswered = false
            nextOffer()
          } finally {
            restoring = false
          }
        }
      }, {
        label: t('editor.post.restore.discard'),
        color: 'neutral',
        variant: 'ghost',
        closeOnClick: false,
        onClick: () => {
          const storage = browserDraftStorage()
          written.set(key, raw)
          if (storage) drop(storage, key)
          if (waits()) unanswered = false
          nextOffer()
        }
      }]
    })
  }

  // What cannot be saved is not kept either.
  if (options.storageKey && options.canSave.value) {
    onMounted(() => {
      const storage = browserDraftStorage()
      const shared = options.storageKey!()
      if (!storage) return
      for (const key of localDraftKeys(storage, shared)) {
        const raw = rawLocalDraft(storage, key)
        const entry = readLocalDraft<T>(storage, key)
        if (!raw || !entry) continue
        // A copy that says what is saved anyway is of no use.
        if (JSON.stringify(entry.draft) === savedState.value) {
          removeLocalDraft(storage, key)
          continue
        }
        // Saving settles the usual copy; that of another window only its own answer.
        if (key === shared) {
          written.set(key, raw)
          unanswered = true
        }
        found.push({ key, raw, entry })
      }
      showOffer()
    })
    // The offer belongs to this screen: on another one it would act on nothing.
    onBeforeUnmount(() => {
      found = []
      if (offer) toast.remove(offer.id)
      offer = undefined
    })

    watchDebounced(() => JSON.stringify(options.draft.value), () => {
      if (dirty.value) keep()
      else if (written.size && !unanswered) forgetCopy()
    }, { debounce: 800 })
    // At once, and under the other name.
    watch(() => options.lockedOut?.(), () => {
      if (dirty.value) keep()
    })
  }

  // Ctrl+S saves instead of opening the browser dialog.
  useEventListener('keydown', (event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault()
      save()
    }
  })

  // Do not lose unsaved work without a word. Where nothing can be saved, a
  // question about it would only be in the way.
  // Who was locked out cannot save: a copy is kept instead, for the next time.
  const wouldLose = () => options.canSave.value && dirty.value && !(options.lockedOut?.() && keep())
  useEventListener('beforeunload', (event: BeforeUnloadEvent) => {
    if (wouldLose()) event.preventDefault()
  })
  onBeforeRouteLeave(() => {
    if (wouldLose() && !window.confirm(t('editor.post.confirmLeave'))) return false
  })
  // Another language of the same post is the same route with another query.
  onBeforeRouteUpdate((to, from) => {
    if (to.fullPath !== from.fullPath && wouldLose() && !window.confirm(t('editor.post.confirmLeave'))) return false
  })

  return { dirty, saving, saveHint, saveDisabled, blocked, blockedHint, save, adopt, saved }
}
