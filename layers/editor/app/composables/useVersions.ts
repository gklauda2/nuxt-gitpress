import type { Ref } from 'vue'
import type { FileVersion, StoredFile, VersionCursor } from './useContentFiles'

/** A version opened next to the editor, together with the one before it. */
export interface OpenVersion<T> {
  entry: FileVersion
  draft: T
  // What it is compared with; `null` for the very first version.
  before: T | null
}

/**
 * The earlier versions of the post or page on the screen: every save is a
 * commit, and the list is the history of the file. Read only when the section
 * is unfolded, and some at a time. Restoring puts a version into the editor;
 * only saving makes it the current one, as a further version.
 */
export function useVersions<T extends object>(options: {
  // Folder of the file: posts or pages
  dir: string
  draft: Ref<T>
  stored: Ref<StoredFile | null>
  dirty: Ref<boolean>
  // Reads a file as the editor does.
  read: (stem: string, raw: string) => T
  // The draft with the text of the version.
  restored: (current: T, version: T) => T
}) {
  const files = useContentFiles(options.dir)
  const { t, locale } = useI18n()
  const toast = useToast()

  const unfolded = ref(false)
  const entries = ref<FileVersion[]>([])
  const status = ref<'idle' | 'loading' | 'ready' | 'failed'>('idle')
  const loadingMore = ref(false)
  const moreFailed = ref(false)
  const next = ref<VersionCursor>()

  const selected = ref<string>()
  const opening = ref(false)
  const openFailed = ref(false)
  const open = shallowRef<OpenVersion<T>>()

  // Which answers still belong to what is on the screen.
  let listRun = 0
  let openRun = 0
  // The versions listed belong to this state of the file. A new slug alone
  // changes its name, not its checksum.
  let listedFor = ''

  const state = () => options.stored.value ? `${options.stored.value.stem}:${options.stored.value.sha}` : ''

  const available = files.canSave
  const more = computed(() => Boolean(next.value))
  const position = computed(() => entries.value.findIndex(entry => entry.id === selected.value))
  const hasOlder = computed(() => position.value >= 0 && (position.value < entries.value.length - 1 || more.value))
  const hasNewer = computed(() => position.value > 0)

  const selectedEntry = computed(() => entries.value[position.value])

  function dateOf(entry: FileVersion) {
    return new Date(entry.date).toLocaleString(locale.value, { dateStyle: 'medium', timeStyle: 'short' })
  }

  async function load() {
    const stored = options.stored.value
    if (!available.value || !stored) return
    const run = ++listRun
    const wanted = state()
    status.value = 'loading'
    entries.value = []
    next.value = undefined
    moreFailed.value = false
    loadingMore.value = false
    underWay = undefined
    try {
      let page = await files.versions({ stem: stored.stem })
      // Shortly after a save GitHub can still answer with the state before it.
      for (const pause of [1500, 3000]) {
        if (run !== listRun || page.versions[0]?.sha === stored.sha) break
        await new Promise(resolve => setTimeout(resolve, pause))
        if (run !== listRun) return
        page = await files.versions({ stem: stored.stem })
      }
      if (run !== listRun) return
      entries.value = page.versions
      next.value = page.next
      // Without the version just saved the list is asked for again when it is
      // next unfolded.
      listedFor = page.versions[0]?.sha === stored.sha ? wanted : ''
      status.value = 'ready'
    }
    catch {
      if (run === listRun) status.value = 'failed'
    }
  }

  // Whoever asks while further versions are on their way waits for the same answer.
  let underWay: Promise<boolean> | undefined
  /** Lists further versions. Returns whether that worked. */
  function loadMore(): Promise<boolean> {
    const run = listRun
    const mine = underWay ?? fetchMore().finally(() => {
      if (underWay === mine) underWay = undefined
    })
    underWay = mine
    return mine.then(done => done && run === listRun)
  }

  async function fetchMore(): Promise<boolean> {
    const cursor = next.value
    if (!cursor) return false
    const run = listRun
    loadingMore.value = true
    try {
      const page = await files.versions(cursor)
      if (run !== listRun) return false
      const known = new Set(entries.value.map(entry => entry.id))
      entries.value = [...entries.value, ...page.versions.filter(entry => !known.has(entry.id))]
      next.value = page.next
      moreFailed.value = false
      return true
    }
    catch {
      if (run === listRun) moreFailed.value = true
      return false
    }
    finally {
      if (run === listRun) loadingMore.value = false
    }
  }

  // What a version says never changes: each is fetched once.
  const texts = new Map<string, string>()
  async function draftsOf(versions: FileVersion[]): Promise<T[]> {
    const missing = versions.filter((entry, at) => !texts.has(entry.sha) && versions.findIndex(other => other.sha === entry.sha) === at)
    if (missing.length) for (const file of await files.read(missing)) texts.set(file.sha, file.raw)
    return versions.map((entry) => {
      const raw = texts.get(entry.sha)
      if (raw === undefined) throw new Error(t('editor.versions.failed'))
      return options.read(entry.stem, raw)
    })
  }

  async function show(id: string) {
    const run = ++openRun
    selected.value = id
    opening.value = true
    openFailed.value = false
    try {
      // The version before it may be on the next page of the list.
      if (position.value === entries.value.length - 1 && more.value && !(await loadMore())) throw new Error(t('editor.versions.failed'))
      if (run !== openRun) return
      const entry = entries.value[position.value]
      if (!entry) return close()
      const older = entries.value[position.value + 1]
      const [draft, before] = await draftsOf(older ? [entry, older] : [entry])
      if (run !== openRun || !draft) return
      open.value = { entry, draft, before: before ?? null }
    }
    catch {
      if (run === openRun) openFailed.value = true
    }
    finally {
      if (run === openRun) opening.value = false
    }
  }

  function close() {
    openRun++
    selected.value = undefined
    opening.value = false
    openFailed.value = false
    open.value = undefined
  }

  function step(by: 1 | -1) {
    const entry = entries.value[position.value + by]
    if (entry) void show(entry.id)
  }

  const candidate = computed(() => open.value && options.restored(options.draft.value, open.value.draft))
  // Nothing to restore where the editor holds the same already.
  const same = computed(() => !candidate.value || JSON.stringify(candidate.value) === JSON.stringify(options.draft.value))

  /** Puts the open version into the editor. Returns whether that happened. */
  function restore(): boolean {
    const version = open.value
    if (!version || !candidate.value || same.value) return false
    if (options.dirty.value && !window.confirm(t('editor.versions.confirmRestore'))) return false
    options.draft.value = candidate.value
    close()
    toast.add({
      title: t('editor.versions.restored', { date: dateOf(version.entry) }),
      description: t('editor.versions.restoredHint'),
      icon: 'i-lucide-history',
      color: 'info'
    })
    return true
  }

  watch(unfolded, (isOpen) => {
    if (isOpen && options.stored.value && listedFor !== state() && status.value !== 'loading') void load()
  })
  // A save adds a version: the list is read again, now or when it is next seen.
  watch(state, () => {
    close()
    if (unfolded.value) return void load()
    // A list still on its way is that of the state before.
    listRun++
    status.value = 'idle'
  })

  return reactive({
    available, unfolded, entries, status, more, loadingMore, moreFailed,
    selected, selectedEntry, opening, openFailed, open, hasOlder, hasNewer, same,
    dateOf, load, loadMore, show, close, step, restore
  })
}

/** What the parts of the screen know about the versions; the drafts are a post or a page. */
export type Versions = Omit<ReturnType<typeof useVersions<PostDraft>>, 'open'> & {
  open?: OpenVersion<PostDraft> | OpenVersion<PageDraft>
}
