// The software was called nuxt-gitpress before it was called PlainPress. A
// blog from that time runs on: the package with the old name only brings the
// new one along. What is left of the old name lies in a few files of the
// blog, and the administration replaces it there in one commit
// (`useSoftwareUpdate`).

export const SOFTWARE_NAME = 'plainpress'
export const FORMER_NAME = 'nuxt-gitpress'
export const UPDATE_WORKFLOW = '.github/workflows/update.yml'

const CODE = /\.(?:[cm]?[jt]s|vue|s?css)$/
const SKILL = /^\.(?:claude|agents)\/skills\/port-wordpress-theme\/SKILL\.md$/
// Texts and images of the blog, and what is not written by hand.
const LEFT_ALONE = /^(?:content|public|node_modules)\/|(?:^|\/)node_modules\//
// Not in the address of the old repository or the old demo, nor as a part of
// another name.
const NAME = /(?<!gklauda2\/|[\w-])nuxt-gitpress(?![\w-]|\.vercel\.app)/g
// Where a command stands, or before what only the software understands: a
// project or a branch may be called the same.
const COMMANDS = /(?<=(?:^|[&|;(]|\bnpx(?:\s+-\S+)*\s)\s*)gitpress(?=\s|$)|(?<![\w./-])gitpress(?=\s+(?:--dir|dev|generate|build|typecheck|new|import|skills|deploy)\b)/g
// Neither exists after the move.
const GONE = /node_modules\/(?:\.bin\/gitpress|nuxt-gitpress)\b/
const HOST_COMMANDS = ['buildCommand', 'devCommand', 'installCommand', 'ignoreCommand']

/** Whether a file, named from the folder of the blog, can hold the old name. */
export function mayNameSoftware(path: string): boolean {
  return ['package.json', 'package-lock.json', 'vercel.json'].includes(path)
    || (!LEFT_ALONE.test(path) && CODE.test(path)) || SKILL.test(path)
}

/** Whether the `package.json` of a blog still asks for the old name. */
export function namesFormer(manifest: string): boolean {
  try {
    return !!(JSON.parse(manifest) as Manifest).dependencies?.[FORMER_NAME]
  }
  catch {
    return false
  }
}

interface Manifest {
  dependencies?: Record<string, string>
  scripts?: Record<string, string>
}
interface Lock {
  packages?: Record<string, Manifest & { version?: string }>
}

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`

/** The same dependencies with the new name, in alphabetical order like npm writes them. */
function renamed(dependencies: Record<string, string>, range: string): Record<string, string> {
  const { [FORMER_NAME]: _, ...others } = dependencies
  return Object.fromEntries(Object.entries({ ...others, [SOFTWARE_NAME]: range }).sort(([a], [b]) => a < b ? -1 : 1))
}

function movedCommand(text: string): string {
  const moved = text.replace(NAME, SOFTWARE_NAME).replace(COMMANDS, SOFTWARE_NAME)
  if (GONE.test(moved)) throw new Error('A command names the software in an unknown way.')
  return moved
}

/** The file of the host: only its commands, not an address that is redirected. */
function movedHost(text: string): string {
  const host = JSON.parse(text) as Record<string, unknown>
  let moved = text
  for (const key of HOST_COMMANDS) {
    const command = host[key]
    if (typeof command === 'string') moved = moved.replace(JSON.stringify(command), () => JSON.stringify(movedCommand(command)))
  }
  return moved
}

const parts = (version: string) => version.split('.').map(Number)
const newest = (versions: (string | undefined)[]) => versions
  .map(version => version?.match(/\d+\.\d+\.\d+/)?.[0])
  .filter(version => version !== undefined)
  .sort((a, b) => parts(b).map((part, at) => part - parts(a)[at]!).find(Boolean) ?? 0)[0]!

/** The version to ask for: never an older one than the blog has already. */
function versionFor(files: readonly { path: string, text: string }[], version: string): string {
  const parsed = (path: string) => JSON.parse(files.find(file => file.path === path)?.text ?? '{}') as Manifest & Lock
  return newest([version, parsed('package.json').dependencies?.[SOFTWARE_NAME], parsed('package-lock.json').packages?.[`node_modules/${SOFTWARE_NAME}`]?.version])
}

function movedManifest(text: string, version: string): string {
  const manifest = JSON.parse(text) as Manifest
  manifest.dependencies = renamed(manifest.dependencies ?? {}, `^${version}`)
  for (const [name, command] of Object.entries(manifest.scripts ?? {})) {
    manifest.scripts![name] = movedCommand(command)
  }
  return json(manifest)
}

/**
 * The lock file, if it holds exactly the version asked for. Otherwise it stays:
 * the host installs from `package.json` then, and the next update by itself
 * writes a new one.
 */
function movedLock(text: string, version: string): string {
  const lock = JSON.parse(text) as Lock
  const own = lock.packages?.['']
  if (!own?.dependencies?.[FORMER_NAME] || lock.packages?.[`node_modules/${SOFTWARE_NAME}`]?.version !== version) return text
  own.dependencies = renamed(own.dependencies, `^${version}`)
  // Not replaced but taken out: nothing else needs the package with the old name.
  lock.packages = Object.fromEntries(Object.entries(lock.packages!).filter(([path]) => path !== `node_modules/${FORMER_NAME}`))
  return json(lock)
}

/**
 * The `package.json` of a blog that cannot move: it asks for a version of the
 * software beside the package with the old name, which otherwise would stay at
 * the version the lock file holds. Later ones are welcome.
 */
export function raisedBesideFormer(text: string, version: string): string {
  const manifest = JSON.parse(text) as Manifest
  manifest.dependencies = { ...manifest.dependencies, [SOFTWARE_NAME]: `>=${version}` }
  return json(manifest)
}

/**
 * The files that change when a blog takes on the new name. `files` are those
 * `mayNameSoftware` picks, named from the folder of the blog, and the update
 * workflow under its full name. Throws if the blog does not look as expected:
 * half a move would be one that does not build.
 */
export function moveToNewName<T extends { path: string, text: string }>(files: readonly T[], version: string): T[] {
  const manifest = files.find(file => file.path === 'package.json')
  if (!manifest || !namesFormer(manifest.text)) throw new Error('The blog does not name the software as a dependency.')
  const config = files.find(file => /^nuxt\.config\.[cm]?[jt]s$/.test(file.path))
  if (!config || config.text.search(NAME) < 0) throw new Error('The configuration does not name the software.')

  const wanted = versionFor(files, version)
  const changed = files.map((file) => {
    if (file.path === 'package.json') return { ...file, text: movedManifest(file.text, wanted) }
    if (file.path === 'package-lock.json') return { ...file, text: movedLock(file.text, wanted) }
    if (file.path === 'vercel.json') return { ...file, text: movedHost(file.text) }
    const text = file.text.replace(NAME, SOFTWARE_NAME)
    if (file.path !== UPDATE_WORKFLOW) return { ...file, text }
    return {
      ...file,
      text: text
        .replaceAll('gitpress.releaseAgeExclude', `${SOFTWARE_NAME}.releaseAgeExclude`)
        // The lock file of before may not know the new name yet.
        .replace('lock.packages["node_modules/plainpress"].version', 'lock.packages["node_modules/plainpress"]?.version')
    }
  })
  return changed.filter((file, index) => file.text !== files[index]!.text)
}
