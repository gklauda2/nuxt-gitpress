// Decides for Vercel whether the blog has to be built again; `vercel.json`
// names it as `ignoreCommand`. A blog that is still two projects enters it in
// the settings of each as "Ignored Build Step", for the administration as
//
//   node ignore-build.mjs --admin
//
// If the script ends with 0, Vercel skips the build; with 1 it builds.
//
// The administration reads and writes the texts at GitHub. It is built again
// only if the software, the configuration, the theme or the settings change.
//
// No build is needed as long as nothing changes on the public site:
// - a draft is created, saved or deleted (`draft: true`),
// - a file is newly uploaded to the media library. It goes online with the
//   next build, that is as soon as something published uses it.
//
// Everything else builds, also in doubt: rather one build too many than a
// change that does not appear.
import { execFileSync } from 'node:child_process'

const DRAFTABLE = /^content\/(?:[a-z]{2,3}(?:-[a-z]{2,4})?\/)?(posts|pages)\/[^/]+\.md$/
const UPLOAD = /^public\/uploads\//
// What the administration is not made of: texts and images, and files that
// only accompany the blog.
const NOT_ADMIN = /^(?:content\/(?!settings\.yml$)|public\/|\.|README\.md$|LICENSE$|ignore-build\.mjs$)/
const forAdmin = process.argv.includes('--admin')

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] })
}

function build(reason) {
  console.log(`Building: ${reason}`)
  process.exit(1)
}

/** The state the site showed last; otherwise the commit before this one. */
function baseCommit() {
  const deployed = process.env.VERCEL_GIT_PREVIOUS_SHA
  if (deployed) {
    try {
      git('cat-file', '-e', `${deployed}^{commit}`)
      return deployed
    }
    catch {
      // That state lies outside of what Vercel checked out. The commit before
      // this one would not tell the administration what it has missed.
      if (forAdmin) build('the state shown last is not at hand')
    }
  }
  return 'HEAD^'
}

/** Whether the file is a draft in that state. */
function isDraft(commit, path) {
  let text
  try {
    text = git('show', `${commit}:${path}`)
  }
  catch {
    return false
  }
  const head = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)
  return !!head && /^draft:\s*true\s*$/m.test(head[1])
}

const base = baseCommit()
let listing
try {
  listing = git('diff', '--name-status', '--no-renames', '-z', base, 'HEAD')
}
catch {
  build('no state to compare with')
}

const parts = listing.split('\0').filter(Boolean)
if (forAdmin) {
  const path = parts.find((part, index) => index % 2 === 1 && !NOT_ADMIN.test(part))
  if (path) build(path)
  console.log('No build needed: nothing the administration is made of has changed.')
  process.exit(0)
}
for (let index = 0; index < parts.length; index += 2) {
  const status = parts[index]
  const path = parts[index + 1]
  if (UPLOAD.test(path)) {
    if (status === 'A') continue
    build(`${path} (media library, changed or deleted)`)
  }
  if (DRAFTABLE.test(path)) {
    const before = status === 'A' || isDraft(base, path)
    const after = status === 'D' || isDraft('HEAD', path)
    if (before && after) continue
    build(`${path} (published)`)
  }
  build(path)
}

console.log('No build needed: only drafts and new files of the media library.')
process.exit(0)
