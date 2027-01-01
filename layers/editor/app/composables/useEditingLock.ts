import { useEventListener, useIntervalFn } from '@vueuse/core'
import type { EditingAnswer, EditingReport } from '../../shared/utils/editingLock'

/**
 * Says that this window is editing a file, and learns whether somebody else is
 * (`shared/utils/editingLock.ts`). Who comes second can look, or take over;
 * the window before then cannot save any more. Where the server does not
 * answer, everyone may write: a save never overwrites another one anyway.
 */
export function useEditingLock(options: {
  // Path of the file; none for one that was never saved, which nobody else can open.
  file: () => string | undefined
  // The file is ours again after somebody else had it: it may say something new.
  gained: () => Promise<void>
}) {
  const { configured, demo } = useEditorSession()
  const { t } = useI18n()
  const toast = useToast()
  const address = `${useRuntimeConfig().app.baseURL}api/editing`

  // `held`: somebody else was here first. `lost`: somebody else took over.
  // `free`: they are done since.
  const state = ref<'open' | 'held' | 'lost' | 'free'>('open')
  const holder = ref<EditingAnswer['holder']>()
  // The notice was closed to look at the text only.
  const looking = ref(false)
  const busy = ref(false)
  const blocked = computed(() => state.value !== 'open' || busy.value)

  let file: string | undefined
  let rank: Pick<EditingAnswer, 'since' | 'seen'> = {}
  // One after the other, so that an older answer never comes last.
  let queue: Promise<unknown> = Promise.resolve()

  const reportOf = (action: EditingReport['action'], path: string): EditingReport => ({ file: path, window: WINDOW_ID, action, ...rank, ...(action === 'take' && holder.value ? { over: holder.value.since } : {}) })

  function report(action: 'claim' | 'take' | 'look'): Promise<void> {
    const next = queue.catch(() => {}).then(async () => {
      const path = file
      if (!path) return
      const answer = await $fetch<EditingAnswer>('/api/editing', { method: 'POST', body: reportOf(action, path), timeout: 15_000, retry: 0 })
      if (path !== file) return
      if (answer.mine) {
        rank = { since: answer.since, seen: answer.seen }
        state.value = 'open'
        holder.value = undefined
        looking.value = false
        return
      }
      if (answer.holder) {
        if (action !== 'look') state.value = state.value === 'lost' || (state.value === 'open' && rank.since !== undefined) ? 'lost' : 'held'
        else if (state.value === 'free') state.value = 'held'
        holder.value = answer.holder
        rank = {}
      }
      else if (action === 'look') state.value = 'free'
    })
    queue = next
    return next
  }

  /** Also works while the page goes away. */
  function release() {
    if (file && state.value === 'open') {
      navigator.sendBeacon(address, new Blob([JSON.stringify(reportOf('release', file))], { type: 'application/json' }))
    }
    file = undefined
    rank = {}
  }

  function begin(path: string | undefined) {
    release()
    state.value = 'open'
    looking.value = false
    file = path
    if (path) void report('claim').catch(() => {})
  }

  const tick = () => {
    if (file) void report(state.value === 'open' ? 'claim' : 'look').catch(() => {})
  }

  if (!demo) {
    onMounted(() => {
      watch(() => configured.value ? options.file() : undefined, begin, { immediate: true })
      useIntervalFn(tick, REPORT_MS)
    })
    onBeforeUnmount(release)
    useEventListener(window, 'pagehide', release)
    // The browser may bring the page back as it was left.
    useEventListener(window, 'pageshow', (event: PageTransitionEvent) => {
      if (event.persisted && configured.value) begin(options.file())
    })
    useEventListener(document, 'visibilitychange', () => {
      if (!document.hidden) tick()
    })
  }

  /** Goes on here: takes over from somebody else, or takes what is free again. */
  async function edit() {
    if (busy.value) return
    busy.value = true
    try {
      try {
        await report(state.value === 'free' ? 'claim' : 'take')
      }
      catch {
        toast.add({ title: t('editor.lock.failed'), color: 'error', icon: 'i-lucide-triangle-alert' })
        return
      }
      if (state.value === 'open') await options.gained()
    }
    catch (error) {
      // It is ours, only what was saved last could not be read. Saving over it
      // is not possible; the conflict would come up then.
      toast.add({ title: error instanceof Error ? error.message : t('editor.common.unknownError'), color: 'error', icon: 'i-lucide-triangle-alert' })
    }
    finally {
      busy.value = false
    }
  }

  return reactive({ state, holder, blocked, looking, busy, edit })
}

export type EditingLock = ReturnType<typeof useEditingLock>
