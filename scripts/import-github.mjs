// The import of a blog as a run at GitHub. The administration starts it with a
// branch of its own (`layers/editor/app/composables/useBlogImport.ts`): on it lie the
// export of the old blog, what this script needs to know, and the workflow
// that calls it (`layers/editor/app/assets/import.yml`).
//
// The media library comes first, in portions. Each goes to a second branch, so
// that a run that is cut off loses minutes and not hours, and the next one
// goes on from there. The blog itself is touched once, at the very end and by
// one commit: until then nothing of the import is to be seen, and the host
// builds the blog a single time.
//
// How far it is, the administration reads from the status of the commit that
// started the run. Every word there is one of `state key=value key=value`.
//
// The packages that read the export and convert the images run in processes of
// their own, which are not given the token.
import { spawn, spawnSync } from 'node:child_process'
import { appendFileSync, copyFileSync, createReadStream, createWriteStream, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { createGunzip } from 'node:zlib'

const FOLDER = 'gitpress-import'
const START_BRANCH = 'gitpress-import'
const FILES_BRANCH = 'gitpress-import-files'
const CONTEXT = 'gitpress-import'
const IMPORTER = fileURLToPath(new URL('./import-wordpress.mjs', import.meta.url))

const { env } = process
const token = env.GH_TOKEN ?? ''
const start = env.GITHUB_SHA ?? ''
const temp = env.RUNNER_TEMP ?? ''
// GitHub ends a job after six hours.
const LIMIT_MS = Number(env.IMPORT_LIMIT_MINUTES ?? 320) * 60_000
const PORTION_MINUTES = Number(env.IMPORT_PORTION_MINUTES ?? 10)
// GitHub takes no push above 2 GB, and asks for repositories below 5 GB.
const PORTION_MB = 1000
const LARGEST_MB = 4500
// A commit takes a thousand statuses, and a run lasts more than five hours.
const REPORT_EVERY_MS = 60_000
const began = Date.now()

/** An end the administration has words for. */
class Stop extends Error {
  constructor(reason) {
    super(reason)
    this.reason = reason
  }
}

const withoutToken = { ...env }
delete withoutToken.GH_TOKEN

function git(args, { input, access = false, allowFailure = false } = {}) {
  const extra = access && token
    ? { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: `http.${env.GITHUB_SERVER_URL}/.extraheader`, GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${Buffer.from(`x-access-token:${token}`).toString('base64')}` }
    : {}
  const result = spawnSync('git', args, { encoding: 'utf8', input, maxBuffer: 256 * 1024 * 1024, env: { ...withoutToken, ...extra } })
  if (result.status !== 0 && !allowFailure) throw new Error(`git ${args[0]}: ${result.stderr || result.error?.message}`)
  return result.status === 0 ? result.stdout.trim() : undefined
}

const words = values => Object.entries(values).map(([key, value]) => `${key}=${value}`).join(' ')

let told = ''
async function tell(state, word, values = {}) {
  const description = `${word} ${words(values)}`.trim().slice(0, 140)
  if (description === told) return
  // Without the last word the administration would wait for ever.
  for (const pause of state === 'pending' ? [0] : [0, 5000, 20_000, 60_000]) {
    if (pause) await new Promise(done => setTimeout(done, pause))
    try {
      const response = await fetch(`${env.GITHUB_API_URL}/repos/${env.GITHUB_REPOSITORY}/statuses/${start}`, {
        method: 'POST',
        headers: { 'Accept': 'application/vnd.github+json', 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          state,
          context: CONTEXT,
          description,
          target_url: `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`
        })
      })
      if (response.ok) {
        told = description
        return
      }
      console.log(`Status not taken: ${response.status}`)
    }
    catch (error) {
      // The import does not depend on being watched.
      console.log(`Status not sent: ${error.message}`)
    }
  }
}

/** What the administration left on the branch: where the blog is, and what the commit is to be called. */
function readOrder() {
  const order = JSON.parse(readFileSync(join(FOLDER, 'start.json'), 'utf8'))
  if (typeof order.branch !== 'string' || git(['check-ref-format', '--branch', order.branch], { allowFailure: true }) === undefined) throw new Error('No usable branch in start.json')
  const dir = typeof order.dir === 'string' ? order.dir.replace(/\/+$/, '') : ''
  if (dir && !/^[\w.-]+(?:\/[\w.-]+)*$/.test(dir)) throw new Error('No usable folder in start.json')
  if (dir.split('/').includes('..')) throw new Error('No usable folder in start.json')
  return { branch: order.branch, dir: dir || '.', message: String(order.message || 'Blog imported').slice(0, 200) }
}

async function unpackExport(file) {
  const parts = readdirSync(FOLDER).filter(name => /^part-\d+$/.test(name)).sort()
  if (!parts.length) throw new Error('The export is missing on the branch')
  async function* read() {
    for (const part of parts) yield* createReadStream(join(FOLDER, part))
  }
  await pipeline(Readable.from(read()), createGunzip(), createWriteStream(file))
}

/** Whoever discards the import takes the branch away, or starts anew from another commit. */
function stillWanted() {
  const answer = git(['ls-remote', 'origin', `refs/heads/${START_BRANCH}`], { access: true, allowFailure: true })
  // No answer at all is a fault of the network, not a decision.
  if (answer !== undefined && !answer.startsWith(start)) throw new Stop('cancelled')
}

function runImporter(site, exportFile, resultFile, recordFile, args, report) {
  rmSync(resultFile, { force: true })
  const read = () => {
    try {
      return JSON.parse(readFileSync(resultFile, 'utf8'))
    }
    catch {
      return undefined
    }
  }
  return new Promise((done, failed) => {
    const child = spawn(process.execPath, [IMPORTER, site, exportFile, '--fetch', '--result', resultFile, '--record', recordFile, ...(env.IMPORT_PATIENCE ? ['--patience', env.IMPORT_PATIENCE] : []), ...args], { stdio: 'inherit', env: withoutToken })
    const timer = setInterval(() => {
      const result = read()
      if (result) void report?.(result)
    }, REPORT_EVERY_MS)
    child.on('error', failed)
    child.on('exit', (code) => {
      clearInterval(timer)
      const result = read()
      // Offline: what was fetched until then is kept first.
      if (result?.offline) done(result)
      else if (code !== 0 || !result) failed(new Error(`The importer ended with ${code}`))
      else done(result)
    })
  })
}

const owner = `${env.GITHUB_REPOSITORY_OWNER} <${env.GITHUB_REPOSITORY_OWNER_ID}+${env.GITHUB_REPOSITORY_OWNER}@users.noreply.github.com>`
/** The owner as author, by the address GitHub gives every account: Vercel's free plan deploys private repositories only for commits of the owner. */
function commit(message) {
  git(['-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'commit', '--quiet', '--no-verify', '--author', owner, '-F', '-'], { input: message })
}

async function run() {
  const order = readOrder()
  const site = resolve(order.dir)
  const inSite = path => order.dir === '.' ? path : `${order.dir}/${path}`
  const uploads = inSite('public/uploads')
  const exportFile = join(temp, 'export.xml')
  const resultFile = join(temp, 'import-result.json')
  const recordFile = join(temp, 'import-record.json')
  const keptRecord = join(FOLDER, 'record.json')
  await tell('pending', 'reading')
  await unpackExport(exportFile)

  const list = (from, to) => (git(['diff', '--name-only', '--no-renames', '--diff-filter=A', '-z', from, to, '--', uploads]) ?? '').split('\0').filter(Boolean)
  const blobs = from => new Map(git(['ls-tree', '-r', '-z', from, '--', uploads]).split('\0').filter(Boolean).map((line) => {
    const [about, path] = line.split('\t')
    return [path, about.split(' ')[2]]
  }))
  /**
   * Brings the files of the import from the commit `from` onto the blog as it
   * is at `base`. Where another file has got the name meanwhile, that one
   * stays; the importer then finds a new place for its own.
   */
  const take = (from, paths, base) => {
    const [theirs, ours] = [blobs(base), blobs(from)]
    const record = JSON.parse(readFileSync(recordFile, 'utf8'))
    const left = new Set()
    const owned = new Set()
    for (const [name, { target }] of Object.entries(record.files)) {
      if (!target) continue
      const stem = `${uploads}/${target.replace(/\.[a-z0-9]+$/i, '')}`
      const group = [`${uploads}/${target}`, ...[480, 960, 1600].map(width => `${stem}.${width}.avif`)].filter(path => ours.has(path))
      if (group.length && !group.some(path => theirs.has(path) && theirs.get(path) !== ours.get(path))) {
        for (const path of group) owned.add(path)
        continue
      }
      for (const path of group) left.add(path)
      delete record.files[name]
    }
    writeFileSync(recordFile, JSON.stringify(record))
    const wanted = paths.filter(path => owned.has(path) && !left.has(path) && !theirs.has(path))
    if (wanted.length) git(['checkout', from, '--pathspec-from-file=-', '--pathspec-file-nul'], { input: wanted.join('\0') })
  }

  // What an earlier run got as far as.
  if (git(['fetch', '--quiet', '--depth=1', 'origin', `refs/heads/${FILES_BRANCH}`], { access: true, allowFailure: true }) !== undefined) {
    const earlier = git(['rev-parse', 'FETCH_HEAD'])
    const record = git(['show', `${earlier}:${keptRecord.replaceAll('\\', '/')}`], { allowFailure: true })
    if (record) {
      writeFileSync(recordFile, record)
      take(earlier, list(start, earlier), start)
    }
  }

  // --- The media library, in portions ---
  let last = Infinity
  let idle = 0
  let size = 0
  for (;;) {
    stillWanted()
    const result = await runImporter(site, exportFile, resultFile, recordFile, ['--media-only', '--minutes', String(PORTION_MINUTES), '--megabytes', String(PORTION_MB)],
      now => tell('pending', 'files', { done: now.files - now.left, of: now.files }))
    copyFileSync(recordFile, keptRecord)
    git(['add', '--force', '--', keptRecord])
    if (existsSync(uploads)) git(['add', '--', uploads])
    if (git(['diff', '--cached', '--quiet'], { allowFailure: true }) === undefined) {
      commit('Files of the import so far')
      stillWanted()
      // The branch is this script's own; a new try builds it on another commit.
      git(['push', '--quiet', '--force', 'origin', `HEAD:refs/heads/${FILES_BRANCH}`], { access: true })
      stillWanted()
    }
    if (result.offline) throw new Stop('offline')
    await tell('pending', 'files', { done: result.files - result.left, of: result.files })
    size = git(['ls-tree', '-r', '-l', '-z', 'HEAD', '--', uploads]).split('\0').reduce((sum, line) => sum + (Number(line.split(/\s+/)[3]) || 0), 0)
    if (size > LARGEST_MB * 1e6) throw new Stop('size')
    if (!result.left) break
    idle = result.open < last ? 0 : idle + 1
    last = result.open
    if (idle >= 3) throw new Stop('stuck')
    if (Date.now() - began > LIMIT_MS) throw new Stop('time')
  }

  // --- The texts, on the newest state of the blog ---
  const files = git(['rev-parse', 'HEAD'])
  const added = list(start, files)
  const filesRecord = join(temp, 'import-record-files.json')
  copyFileSync(recordFile, filesRecord)
  await tell('pending', 'texts')
  for (let attempt = 1; ; attempt++) {
    git(['fetch', '--quiet', '--depth=1', 'origin', `refs/heads/${order.branch}`], { access: true })
    const base = git(['rev-parse', 'FETCH_HEAD'])
    git(['checkout', '--quiet', '--force', '--detach', base])
    git(['clean', '--quiet', '-fd', '--', inSite('content'), inSite('public')])
    // Only what the import brought: a file somebody removed meanwhile stays away.
    copyFileSync(filesRecord, recordFile)
    take(files, added, base)
    const result = await runImporter(site, exportFile, resultFile, recordFile, [])
    if (result.offline) throw new Stop('offline')
    git(['add', '--', inSite('content')])
    if (existsSync(uploads)) git(['add', '--', uploads])
    const numbers = { posts: result.posts, pages: result.pages, files: result.files - result.missing, missing: result.missing, skipped: result.existing }
    let head = base
    if (git(['diff', '--cached', '--quiet'], { allowFailure: true }) === undefined) {
      commit(order.message)
      head = git(['rev-parse', 'HEAD'])
      stillWanted()
      // A post saved meanwhile is no reason to give up: once more, on top of it.
      if (git(['push', '--quiet', 'origin', `HEAD:refs/heads/${order.branch}`], { access: true, allowFailure: true }) === undefined) {
        if (attempt === 4) throw new Error('The branch of the blog does not take the import')
        continue
      }
    }
    writeReport(join(site, '.data', 'import-report.txt'))
    await tell('success', 'done', { ...numbers, commit: head })
    break
  }
  for (const branch of [START_BRANCH, FILES_BRANCH]) git(['push', '--quiet', 'origin', `:refs/heads/${branch}`], { access: true, allowFailure: true })
}

/** What was left out or missing, on the page of the run. */
function writeReport(file) {
  if (!env.GITHUB_STEP_SUMMARY || !existsSync(file)) return
  // Text of the old blog: indented, it cannot become anything but text.
  const text = readFileSync(file, 'utf8').slice(0, 900_000).split('\n').map(line => `    ${line}`).join('\n')
  appendFileSync(env.GITHUB_STEP_SUMMARY, `# Import\n\n${text}\n`)
}

try {
  if (!token || !/^[0-9a-f]{40}$/.test(start) || !temp) throw new Error('This script runs in the workflow of an import.')
  await run()
}
catch (error) {
  const reason = error instanceof Stop ? error.reason : 'error'
  console.error(error instanceof Stop ? `Stopped: ${reason}` : error)
  // Whoever discards an import wants nothing left of it. If another one has begun, the branch is that one's.
  if (reason === 'cancelled' && git(['ls-remote', 'origin', `refs/heads/${START_BRANCH}`], { access: true, allowFailure: true }) === '') {
    git(['push', '--quiet', 'origin', `:refs/heads/${FILES_BRANCH}`], { access: true, allowFailure: true })
  }
  await tell(reason === 'cancelled' ? 'error' : 'failure', 'failed', { reason })
  // The workflow reports a failure of its own only where this script could not.
  if (env.GITHUB_OUTPUT) writeFileSync(env.GITHUB_OUTPUT, 'reported=true\n', { flag: 'a' })
  process.exitCode = 1
}
