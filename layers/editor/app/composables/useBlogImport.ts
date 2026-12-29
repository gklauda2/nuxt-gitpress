import { useSessionStorage } from '@vueuse/core'
import workflow from '../assets/import.yml?raw'

const ASK_EVERY_MS = 5000
// A runner is there within seconds; after this long something is in the way.
const LATE_MS = 3 * 60 * 1000

export type ImportProblem = ExportProblem | 'empty' | 'public' | 'rights' | 'start'

/**
 * The import of an old blog: read the export here, hand it to GitHub, follow
 * the run there. The run belongs to the blog and not to this window: whoever
 * opens the page sees the one that is going on.
 */
export function useBlogImport() {
  const { config, target, client, configured, signedIn } = useEditorSession()
  const blogText = useBlogText()
  const committed = useCommitted()

  const summary = ref<ExportSummary>()
  const reading = ref<number>()
  const starting = ref(false)
  const problem = ref<ImportProblem>()
  const run = ref<ImportState>()
  const since = ref(0)
  const late = ref(false)
  const repositoryAddress = ref('')
  // Which run this window has seen, for the time after its branch is gone.
  const watched = useSessionStorage('blog:import', '')

  const available = computed(() => configured.value && signedIn.value)
  const dir = String(config.contentPath).split('/').slice(0, -1).join('/')
  let packed: Blob | undefined

  async function choose(files: File[]) {
    problem.value = undefined
    summary.value = undefined
    packed = undefined
    if (!files.length) return
    reading.value = 0
    try {
      const result = await readExport(files, (share) => { reading.value = share })
      if (!result.summary.posts && !result.summary.pages) problem.value = 'empty'
      else {
        summary.value = result.summary
        packed = result.packed
      }
    } catch (error) {
      problem.value = error instanceof ExportError ? error.problem : 'foreign'
    } finally {
      reading.value = undefined
    }
  }

  const refused = (error: unknown): ImportProblem => error instanceof GithubError && [403, 404].includes(error.status) ? 'rights' : 'start'

  /** What the branch of an import needs besides the export. */
  async function branchFiles() {
    const vercel = await client().getFile(target.value, dir ? `${dir}/vercel.json` : 'vercel.json')
    const texts = importFiles({ workflow, dir, branch: target.value.branch, message: blogText('editor.commit.imported'), vercel: vercel?.text })
    return Promise.all(texts.map(async file => ({ path: file.path, content: await blobToBase64(new Blob([file.text])) })))
  }

  async function start() {
    if (!packed || starting.value) return
    starting.value = true
    problem.value = undefined
    try {
      const api = client()
      const info = await api.repositoryInfo(target.value)
      repositoryAddress.value = info.address
      if (!info.hidden) {
        problem.value = 'public'
        return
      }
      // Somebody else, or another window, was faster: that import is shown instead.
      const running = await api.branchHead(target.value, IMPORT_BRANCH)
      if (running) {
        summary.value = undefined
        packed = undefined
        follow(running)
        return
      }
      const files = await branchFiles()
      for (let at = 0, index = 0; at < packed.size; at += IMPORT_PART_BYTES, index++) {
        files.push({ path: importPartPath(index), content: await blobToBase64(packed.slice(at, at + IMPORT_PART_BYTES)) })
      }
      // What an import of something else had got as far as is of no use to this one.
      await api.deleteBranch(target.value, IMPORT_FILES_BRANCH)
      follow(await api.startBranch(target.value, IMPORT_BRANCH, files, blogText('editor.commit.importStarted')))
      summary.value = undefined
      packed = undefined
    } catch (error) {
      problem.value = refused(error)
    } finally {
      starting.value = false
    }
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  let gone = false

  function follow(sha: string) {
    watched.value = sha
    run.value = { step: 'waiting' }
    since.value = Date.now()
    late.value = false
    void ask()
  }

  async function ask() {
    clearTimeout(timer)
    const sha = watched.value
    if (gone || !sha) return
    try {
      const state = importState(await client().commitStatuses(target.value, sha))
      if (sha !== watched.value || gone) return
      const before = run.value?.step
      run.value = state
      late.value = state.step === 'waiting' && Date.now() - since.value > LATE_MS
      if (late.value && !repositoryAddress.value) repositoryAddress.value = (await client().repositoryInfo(target.value)).address
      if (state.step === 'done') {
        // From here on it is a change like any other: the notice about the build takes over.
        if (before && before !== 'done' && /^[0-9a-f]{40}$/.test(state.commit)) committed.value = state.commit
        return
      }
      if (state.step === 'failed') {
        if (state.reason === 'cancelled') forget()
        return
      }
    } catch {
      // Asked again below.
    }
    if (!gone) timer = setTimeout(ask, ASK_EVERY_MS)
  }

  function forget() {
    clearTimeout(timer)
    watched.value = ''
    run.value = undefined
  }

  const changing = ref(false)
  async function change(action: () => Promise<void>) {
    changing.value = true
    problem.value = undefined
    try {
      await action()
    } catch (error) {
      problem.value = refused(error)
    } finally {
      changing.value = false
    }
  }

  /** Goes on where a run stopped: its files are still there. The software is the one the blog has now. */
  const again = () => change(async () => {
    // Discarded in another window meanwhile.
    if (!await client().branchHead(target.value, IMPORT_BRANCH)) return forget()
    follow(await client().startBranch(target.value, IMPORT_BRANCH, await branchFiles(), blogText('editor.commit.importStarted'), IMPORT_FOLDER))
  })

  /** Without its branch a run ends by itself, before it touches the blog. */
  const discard = () => change(async () => {
    await client().deleteBranch(target.value, IMPORT_BRANCH)
    await client().deleteBranch(target.value, IMPORT_FILES_BRANCH)
    forget()
  })

  const looking = ref(true)
  onMounted(async () => {
    try {
      if (available.value) {
        const sha = await client().branchHead(target.value, IMPORT_BRANCH)
        if (sha) watched.value = sha
        if (watched.value) {
          since.value = Date.now()
          await ask()
        }
      }
    } catch {
      // The page offers a new import; starting it says what is wrong.
    } finally {
      looking.value = false
    }
  })
  onBeforeUnmount(() => {
    gone = true
    clearTimeout(timer)
  })

  return { available, summary, reading, starting, problem, run, late, looking, changing, repositoryAddress, choose, start, again, discard, forget }
}
