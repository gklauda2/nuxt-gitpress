import type { Ref } from 'vue'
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
  let touched = false
  const stopBaseline = watch(() => JSON.stringify(options.draft.value), (state) => {
    if (!touched) savedState.value = state
  }, { flush: 'sync' })
  function touch() {
    if (touched) return
    touched = true
    stopBaseline()
  }
  // A screen reader or voice control clicks without a key or a pointer.
  for (const name of ['keydown', 'pointerdown', 'click', 'beforeinput', 'paste', 'drop'] as const) {
    useEventListener(window, name, touch, { capture: true, passive: true })
  }

  // --- the copy in the browser ----------------------------------------------
  const OFFER_ID = 'draft-restore'
  // Every name a copy of this screen was written or found under.
  const keptUnder = new Set<string>()
  // As long as an older copy waits for an answer, it is not written over.
  let offered = false
  // The same copy also after its notice was swiped away, until something else
  // takes its place.
  let unanswered = false

  function keep() {
    const storage = browserDraftStorage()
    const key = options.storageKey?.()
    if (!storage || !key) return
    // Remembered also when writing fails: an older copy may still lie there.
    keptUnder.add(key)
    unanswered = false
    writeLocalDraft(storage, key, options.draft.value, Date.now(), options.baseVersion?.() ?? '')
  }

  function forgetCopy() {
    const storage = browserDraftStorage()
    if (storage) for (const key of keptUnder) removeLocalDraft(storage, key)
    keptUnder.clear()
    if (offered) toast.remove(OFFER_ID)
    offered = false
    unanswered = false
  }

  // What cannot be saved is not kept either.
  if (options.storageKey && options.canSave.value) {
    onMounted(() => {
      const storage = browserDraftStorage()
      const key = options.storageKey!()
      const entry = storage && readLocalDraft<T>(storage, key)
      if (!storage || !entry) return
      // A copy that says what is saved anyway is of no use.
      if (JSON.stringify(entry.draft) === savedState.value) return removeLocalDraft(storage, key)

      keptUnder.add(key)
      offered = true
      unanswered = true
      const date = new Date(entry.savedAt).toLocaleString(locale.value)
      // A copy of an older version would undo what was saved since.
      const outdated = entry.base !== (options.baseVersion?.() ?? '')
      toast.add({
        id: OFFER_ID,
        title: t('editor.post.restore.title'),
        description: t(outdated ? 'editor.post.restore.outdated' : 'editor.post.restore.description', { date }),
        icon: 'i-lucide-history',
        color: 'warning',
        // A decision, not a notice: it stays until it is answered.
        duration: Infinity,
        progress: false,
        close: false,
        // Swiped away or pushed out: the copy stays where it is, and what is
        // written from here on is kept again.
        'onUpdate:open': (open: boolean) => {
          if (!open) offered = false
        },
        actions: [{
          label: t('editor.post.restore.restore'),
          color: 'primary',
          onClick: () => {
            touch()
            options.draft.value = options.adoptCopy ? options.adoptCopy(entry.draft) : entry.draft
            offered = false
            unanswered = false
            toast.remove(OFFER_ID)
          }
        }, {
          label: t('editor.post.restore.discard'),
          color: 'neutral',
          variant: 'ghost',
          onClick: forgetCopy
        }]
      })
    })
    // The offer belongs to this screen: on another one it would act on nothing.
    onBeforeUnmount(() => {
      if (offered) toast.remove(OFFER_ID)
      offered = false
    })

    watchDebounced(() => JSON.stringify(options.draft.value), () => {
      if (offered) return
      if (dirty.value) keep()
      else if (keptUnder.size && !unanswered) forgetCopy()
    }, { debounce: 800 })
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
  const wouldLose = () => options.canSave.value && dirty.value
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

  return { dirty, saving, saveHint, saveDisabled, blocked, blockedHint, save }
}
