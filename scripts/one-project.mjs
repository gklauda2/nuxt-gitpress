// Site and administration in one project of the host: `plainpress build --one-project`.
//
// The two stay separate builds, as they are with two projects. What comes out
// of them is put into one folder in the form Vercel takes as finished
// (`.vercel/output`, its Build Output API): the public site as plain files,
// the administration behind them as a function that only answers under
// `/admin/`.
import { createHash, randomBytes } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'

export const ADMIN_BASE = '/admin/'

/** The function of the administration, as Nitro names it. */
const FUNCTION = '/__fallback'

/**
 * What the administration is not made of, in the folder of the blog: its texts
 * and images, and what a build leaves behind. Everything else may have a part
 * in it (a theme, a component under `app/`, a file the configuration imports).
 * Names with a dot in front never do. The same rule as in
 * `template/ignore-build.mjs`.
 */
const NOT_ADMIN = ['content', 'public', 'node_modules', 'dist', 'README.md', 'LICENSE', 'ignore-build.mjs']
const SETTINGS = 'content/settings.yml'

/**
 * Addresses the administration needs for itself, right below `/admin/`: its
 * screens (`layers/editor/app/pages`) and its server. A folder of the same
 * name among the public files of a blog must not take their place.
 */
export const ADMIN_NAMES = ['api', 'auth', 'admin', 'backup', 'categories', 'changelog', 'import', 'login', 'media', 'menu', 'page', 'pages', 'post', 'preview', 'settings', 'sidebar', 'themes', '_nuxt', '__nuxt_content']

/**
 * Without a repository to read from, the administration shows the posts and
 * images it was built with: then they are part of it as well.
 */
const CONTENT_FILES = ['content', 'public']

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * A program that reads a page for someone (an AI agent) asks for Markdown,
 * and gets it under the address of the page: the build of the public site
 * writes both (`layers/core/modules/markdown-pages.ts`). The names of files
 * have a dot, the last part of the address of a page has none or a slash behind it.
 */
const PAGE = '^/(?!admin(?:/|$))((?:[^/]+/)*(?:[^/.]+|[^/]+(?=/$)))/?$'
const WANTS_MARKDOWN = [{ type: 'header', key: 'accept', value: '.*text/markdown.*' }]
const MARKDOWN_ROUTES = [
  // What is kept of an answer on the way holds for this kind of request only.
  { src: '^/$', headers: { Vary: 'Accept' }, continue: true },
  { src: PAGE, headers: { Vary: 'Accept' }, continue: true },
  // Search engines take the page, not the same text a second time.
  { src: '^/(?!admin/|uploads/).+\\.md$', headers: { 'X-Robots-Tag': 'noindex' }, continue: true },
  { src: '^/$', has: WANTS_MARKDOWN, dest: '/index.md', check: true },
  { src: PAGE, has: WANTS_MARKDOWN, dest: '/$1.md', check: true }
]

/** After the search for files: a page without such a file (a category, the search) is served as it is. */
const NO_MARKDOWN = { src: '^/(?!admin/|uploads/)(.+)\\.md$', has: WANTS_MARKDOWN, dest: '/$1/', check: true }

/** Where WordPress has its feeds: whoever moved a blog here keeps the readers of them. */
const OLD_FEEDS = { src: '^/((?:[a-z]{2,3}(?:-[a-z]{2,4})?/)?)feed(?:/(?:rss2?|atom))?/?$', status: 308, headers: { Location: '/$1feed.xml' } }

function filesOf(path) {
  if (!existsSync(path)) return []
  try {
    return readdirSync(path, { withFileTypes: true })
      .filter(entry => entry.name !== 'node_modules')
      .flatMap(entry => filesOf(join(path, entry.name)))
  }
  catch {
    // Not a folder.
    return [path]
  }
}

/** Changes as soon as the administration has to be built again. */
export function adminKey(site, extra = [], more = []) {
  const hash = createHash('sha256')
  const own = readdirSync(site).filter(name => !name.startsWith('.') && !NOT_ADMIN.includes(name))
  for (const file of [...new Set([...own, SETTINGS, ...more])].flatMap(name => filesOf(join(site, name))).sort()) {
    hash.update(`${relative(site, file).replace(/\\/g, '/')}\0`).update(readFileSync(file)).update('\0')
  }
  for (const part of extra) hash.update(`${part}\0`)
  return hash.digest('hex')
}

/** `owner/name` of the repository Vercel builds from, or nothing. */
export function repositoryOfHost(env = process.env) {
  if (env.VERCEL_GIT_PROVIDER !== 'github' || !env.VERCEL_GIT_REPO_OWNER || !env.VERCEL_GIT_REPO_SLUG) return ''
  return `${env.VERCEL_GIT_REPO_OWNER}/${env.VERCEL_GIT_REPO_SLUG}`
}

/**
 * The address rules for both. `config` is what Nitro wrote for the
 * administration alone; `shared` names the files and folders in the root of
 * the site that the administration would otherwise carry a second time.
 */
export function mergedConfig(config, shared = []) {
  const routes = config.routes
    // Nitro names the one function once more per address, for the statistics
    // of the host. Those names are left out (see `onlyFunction`).
    .filter(route => !route.dest || route.dest.split('?')[0] === FUNCTION)
    // The last rule of Nitro sends every address to the function.
    .map(route => route.src === '/(.*)' ? { ...route, src: '^/admin(?:/.*)?$' } : route)
  const files = routes.findIndex(route => route.handle === 'filesystem')
  if (files < 0) throw new Error('The build of the administration has an unknown form: no rule for files.')
  if (!routes.some(route => route.src === '^/admin(?:/.*)?$' && route.dest)) throw new Error('The build of the administration has an unknown form: no rule for its function.')
  routes.splice(files + 1, 0, ...shared.map(name => ({
    src: `^/admin/${escapeRegExp(name)}(/.*)?$`,
    dest: `/${name}$1`,
    check: true
  })))
  return {
    ...config,
    routes: [
      { src: '^/admin$', status: 308, headers: { Location: ADMIN_BASE } },
      ...MARKDOWN_ROUTES,
      ...routes,
      NO_MARKDOWN,
      OLD_FEEDS,
      { src: '^/.*$', status: 404, dest: '/404.html' }
    ]
  }
}

/**
 * Removes the further names of the function: links that lead astray once the
 * folder is moved, and that would be copied as whole functions.
 */
function onlyFunction(functions) {
  for (const name of readdirSync(functions)) {
    if (name !== `${FUNCTION.slice(1)}.func`) rmSync(join(functions, name), { recursive: true, force: true })
  }
}

/** The secret the sessions are sealed with, kept with the build cache of the host. */
function appSecret(cache) {
  const file = join(cache, 'app-secret')
  if (existsSync(file)) {
    const kept = readFileSync(file, 'utf8').trim()
    if (/^[0-9a-f]{64}$/.test(kept)) return kept
  }
  // Without a cache a new one is made: everyone signs in again, nothing else.
  const secret = randomBytes(32).toString('hex')
  mkdirSync(cache, { recursive: true })
  writeFileSync(file, secret, { mode: 0o600 })
  return secret
}

/**
 * Builds both. `nuxi(command, env)` runs one build in the folder of the blog
 * and ends the process if it fails.
 */
export function buildOneProject({ site, version, nuxi, env = process.env, log = console.log }) {
  const output = join(site, '.vercel', 'output')
  const cache = join(site, 'node_modules', '.cache', 'plainpress')
  // The secret of the sessions lies there: under the old name of the software
  // it would be lost, and everyone signed out.
  const former = join(site, 'node_modules', '.cache', 'gitpress')
  if (existsSync(former) && !existsSync(cache)) renameSync(former, cache)
  const kept = join(cache, 'admin')
  const stamp = join(cache, 'admin-key')

  // A demo saves nothing, wherever it is built from.
  const demo = env.BLOG_DEMO === '1'
  const repository = demo ? '' : env.NUXT_EDITOR_REPOSITORY || repositoryOfHost(env)
  if (!repository && !demo) {
    // With nowhere to save to there is nobody to sign in. On one's own machine
    // such an administration is open and shows what it was built with, drafts
    // included; under the address of the blog it would show them to everyone.
    const elsewhere = { gitlab: 'GitLab', bitbucket: 'Bitbucket' }[env.VERCEL_GIT_PROVIDER]
    if (env.VERCEL && elsewhere) throw new Error(`This blog lies at ${elsewhere}, but its administration works with GitHub only. Delete this project, sign in to Vercel with GitHub, and create the blog again.`)
    if (env.VERCEL) throw new Error('No repository to save to: Vercel names none on GitHub. Set the variable NUXT_EDITOR_REPOSITORY to <account>/<repository>, or build with --demo for an administration that is open to everyone and shows drafts.')
    log('[plainpress] No repository is known (NUXT_EDITOR_REPOSITORY): the administration stays closed until it is told one.')
  }
  // A secret of its own in the variables of the project wins, at run time too.
  const secret = env.NUXT_APP_SECRET ? '' : appSecret(cache)
  const key = adminKey(site, [version, process.version, process.platform, repository, secret, env.PLAINPRESS_THEME || env.GITPRESS_THEME || '', demo ? 'demo' : ''], repository ? [] : CONTENT_FILES)

  rmSync(output, { recursive: true, force: true })

  // A new post changes nothing about the administration. Keeping it saves
  // the time of its build, and an editor that is open while the site is
  // built finds its files unchanged afterwards.
  if (existsSync(stamp) && existsSync(kept) && readFileSync(stamp, 'utf8') === key) {
    log('[plainpress] The administration is unchanged and taken from the last build.')
  }
  else {
    rmSync(stamp, { force: true })
    rmSync(kept, { recursive: true, force: true })
    nuxi('build', {
      BLOG_ADMIN: '1',
      BLOG_ONE_PROJECT: '1',
      BLOG_REPOSITORY: repository,
      BLOG_APP_SECRET: secret,
      NITRO_PRESET: 'vercel',
      NUXT_APP_BASE_URL: ADMIN_BASE
    })
    // The files of the blog (images, icons) are part of the public site.
    for (const name of sharedFiles(site)) rmSync(join(output, 'static', 'admin', name), { recursive: true, force: true })
    onlyFunction(join(output, 'functions'))
    mkdirSync(cache, { recursive: true })
    renameSync(output, kept)
    writeFileSync(stamp, key)
  }

  nuxi('generate', { NITRO_PRESET: 'static' })

  cpSync(kept, output, { recursive: true })
  const written = join(site, '.output', 'public')
  for (const name of readdirSync(written)) {
    if (name.toLowerCase() === 'admin.md') continue
    if (name.toLowerCase() === 'admin') {
      log('[plainpress] The blog has a page under /admin/, where the administration is: it is left out.')
      continue
    }
    cpSync(join(written, name), join(output, 'static', name), { recursive: true })
  }
  const file = join(output, 'config.json')
  writeFileSync(file, JSON.stringify(mergedConfig(JSON.parse(readFileSync(file, 'utf8')), sharedFiles(site)), null, 2))
  log('[plainpress] Site and administration are in .vercel/output.')
}

/** What lies in the root of the public files, but for names the administration has itself. */
function sharedFiles(site) {
  const folder = join(site, 'public')
  return existsSync(folder) ? readdirSync(folder).filter(name => !ADMIN_NAMES.includes(name.toLowerCase())) : []
}
