// npm run release -- 0.14.0
//
// Makes a version ready: writes its section of the release notes from the
// commits since the last one, raises the number in `package.json` and the
// lock file, and commits the three. It neither pushes nor publishes.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { changelogSection, withSection } from './changelog.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()

function stop(message) {
  console.error(message)
  process.exit(1)
}

const version = process.argv[2] ?? ''
if (!/^\d+\.\d+\.\d+$/.test(version)) stop('Usage: npm run release -- 1.2.3')
if (git('status', '--porcelain')) stop('There are changes that are not committed yet.')

if (git('rev-parse', '--is-shallow-repository') === 'true') stop('This checkout does not have the whole history: git fetch --unshallow')

// The commit that brought the current number is where the last version ends.
const current = JSON.parse(readFileSync(`${root}package.json`, 'utf8')).version
const [now, then] = [version, current].map(text => text.split('.').reduce((sum, part) => sum * 100000 + Number(part), 0))
if (now <= then) stop(`${version} is not newer than ${current}.`)
const last = git('log', '-1', '--format=%H', `-S"version": "${current}"`, '--', 'package.json')
if (!last) stop(`No commit found that raised the version to ${current}.`)

const messages = git('log', '--reverse', '--format=%B%x00', `${last}..HEAD`).split('\0').map(message => message.trim()).filter(Boolean)
const path = `${root}CHANGELOG.md`
let changelog
try {
  const today = new Date().toISOString().slice(0, 10)
  changelog = withSection(readFileSync(path, 'utf8'), version, changelogSection(version, today, messages))
}
catch (error) {
  stop(error.message)
}

const files = ['package.json', 'package-lock.json']
for (const file of files) {
  const manifest = JSON.parse(readFileSync(root + file, 'utf8'))
  manifest.version = version
  if (manifest.packages?.['']) manifest.packages[''].version = version
  writeFileSync(root + file, `${JSON.stringify(manifest, null, 2)}\n`)
}
writeFileSync(path, changelog)

try {
  git('add', 'CHANGELOG.md', ...files)
  git('commit', '-m', `Version ${version}`)
}
catch (error) {
  // Nothing is left half done: the checkout was clean before.
  git('restore', '--staged', '--worktree', 'CHANGELOG.md', ...files)
  stop(`The commit failed, nothing was changed.\n${error.message}`)
}
console.log(changelog.slice(changelog.indexOf(`## ${version}`)).split('\n## ')[0])
console.log('Committed. To correct the notes, edit CHANGELOG.md and amend the commit before pushing.')
