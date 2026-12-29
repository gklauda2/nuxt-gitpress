// An import runs at GitHub (scripts/import-github.mjs). It is started with a
// branch that carries everything it needs, and it says how far it is in the
// status of the commit that started it.

export const IMPORT_BRANCH = 'gitpress-import'
export const IMPORT_FILES_BRANCH = 'gitpress-import-files'
export const IMPORT_CONTEXT = 'gitpress-import'
const FOLDER = 'gitpress-import'

// Every file passes through the server of the administration, and Vercel lets
// no request through above 4.5 MB. Base64 makes a third more of it.
export const IMPORT_PART_BYTES = 3_000_000

/** The files of the branch besides the export; `text` is plain text. */
export function importFiles(options: { workflow: string, dir: string, branch: string, message: string, vercel?: string }): Array<{ path: string, text: string }> {
  const dir = options.dir.replace(/\/+$/, '')
  // Vercel would build a preview of every branch, and these are no blog yet.
  let host: Record<string, unknown> = {}
  try {
    host = JSON.parse(options.vercel || '{}') as Record<string, unknown>
  } catch {
    // Not readable: Vercel could not use it either.
  }
  return [
    { path: '.github/workflows/gitpress-import.yml', text: options.workflow.replaceAll('__DIR__', dir || '.') },
    { path: `${dir ? `${dir}/` : ''}vercel.json`, text: `${JSON.stringify({ ...host, git: { deploymentEnabled: false } }, null, 2)}\n` },
    { path: `${FOLDER}/start.json`, text: `${JSON.stringify({ branch: options.branch, dir, message: options.message })}\n` }
  ]
}

/** The folder with the export, which a run that goes on takes along. */
export const IMPORT_FOLDER = FOLDER

export const importPartPath = (index: number) => `${FOLDER}/part-${String(index).padStart(3, '0')}`

export type ImportFailure = 'offline' | 'time' | 'size' | 'stuck' | 'cancelled' | 'error'
const FAILURES: readonly string[] = ['offline', 'time', 'size', 'stuck', 'cancelled']

export type ImportState
  = | { step: 'waiting' }
    | { step: 'reading' | 'texts', address?: string }
    | { step: 'files', done: number, of: number, address?: string }
    | { step: 'done', posts: number, pages: number, files: number, missing: number, skipped: number, commit: string, address?: string }
    | { step: 'failed', reason: ImportFailure, address?: string }

/** What the statuses of the commit say; the newest word comes first, as GitHub sends it. */
export function importState(statuses: ReadonlyArray<{ context?: string | null, description?: string | null, target_url?: string | null }>): ImportState {
  const status = statuses.find(entry => entry.context === IMPORT_CONTEXT)
  if (!status) return { step: 'waiting' }
  const [word, ...rest] = (status.description ?? '').split(' ')
  const values = new Map(rest.map(pair => pair.split('=') as [string, string]))
  const number = (key: string) => Number(values.get(key)) || 0
  const address = /^https:\/\//.test(status.target_url ?? '') ? status.target_url! : undefined
  switch (word) {
    case 'reading':
    case 'texts': return { step: word, address }
    case 'files': return { step: 'files', done: number('done'), of: number('of'), address }
    case 'done': return { step: 'done', posts: number('posts'), pages: number('pages'), files: number('files'), missing: number('missing'), skipped: number('skipped'), commit: values.get('commit') ?? '', address }
    default: {
      const reason = values.get('reason') ?? ''
      return { step: 'failed', reason: FAILURES.includes(reason) ? reason as ImportFailure : 'error', address }
    }
  }
}
