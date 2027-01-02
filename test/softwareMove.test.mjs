// node --test test/
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { mayNameSoftware, moveToNewName, namesFormer, raisedBesideFormer, UPDATE_WORKFLOW } from '../layers/editor/shared/utils/softwareMove.ts'
import { adoptFormerDrafts, localDraftKey, localDraftKeys } from '../layers/editor/shared/utils/localDraft.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const former = text => text.replaceAll('plainpress', 'nuxt-gitpress').replace(/nuxt-gitpress (?=dev|build|typecheck|import)/g, 'gitpress ').replaceAll('nuxt-gitpress.releaseAgeExclude', 'gitpress.releaseAgeExclude').replace(']?.version\n', '].version\n')
const read = path => readFileSync(join(root, path), 'utf8')
const json = value => `${JSON.stringify(value, null, 2)}\n`

/** A blog as the template made it before the software was renamed. */
function blog() {
  const manifest = JSON.parse(former(read('template/package.json')))
  manifest.dependencies = { 'nuxt-gitpress': '^0.22.0', 'zod': '^4.0.0' }
  return [
    { path: 'package.json', text: json(manifest) },
    { path: 'package-lock.json', text: json({ name: 'my-blog', packages: {
      '': { dependencies: { 'nuxt-gitpress': '^0.22.0', 'zod': '^4.0.0' } },
      'node_modules/nuxt-gitpress': { version: '0.23.0' },
      'node_modules/plainpress': { version: '0.23.0' }
    } }) },
    ...['nuxt.config.ts', 'content.config.ts'].map(path => ({ path, text: former(read(`template/${path}`)) })),
    { path: UPDATE_WORKFLOW, text: former(read(`template/${UPDATE_WORKFLOW}`)) }
  ]
}
const moved = files => new Map(moveToNewName(files, '0.23.0').map(file => [file.path, file.text]))

test('after the move a blog is what the template makes today', () => {
  const files = moved(blog())
  for (const path of ['nuxt.config.ts', 'content.config.ts', UPDATE_WORKFLOW]) assert.equal(files.get(path), read(`template/${path}`), path)
  const manifest = JSON.parse(files.get('package.json'))
  assert.deepEqual(manifest.dependencies, { plainpress: '^0.23.0', zod: '^4.0.0' })
  assert.deepEqual(manifest.scripts, JSON.parse(read('template/package.json')).scripts)
  const { packages } = JSON.parse(files.get('package-lock.json'))
  assert.deepEqual(packages[''].dependencies, manifest.dependencies)
  assert.deepEqual(Object.keys(packages), ['', 'node_modules/plainpress'])
  assert.ok(namesFormer(blog()[0].text))
  assert.ok(!namesFormer(files.get('package.json')))
})

test('a blog is never taken back to an older version', () => {
  const files = blog()
  const asked = files => JSON.parse(moveToNewName(files, '0.9.0').find(file => file.path === 'package.json').text).dependencies.plainpress
  assert.equal(asked(files), '^0.23.0')
  files[0].text = raisedBesideFormer(files[0].text, '0.25.0')
  assert.equal(asked(files), '^0.25.0')
})

test('a lock file with another version stays as it is', () => {
  const files = blog()
  assert.ok(!moveToNewName(files, '0.24.0').some(file => file.path === 'package-lock.json'))
})

test('own themes follow, addresses and other names stay', () => {
  const css = '@source "../../../../node_modules/nuxt-gitpress/layers";'
  const other = '// https://github.com/gklauda2/nuxt-gitpress, https://nuxt-gitpress.vercel.app, my-nuxt-gitpress-theme'
  const files = moved([...blog(), { path: 'theme/app/assets/css/main.css', text: css }, { path: 'theme/app/app.vue', text: other }])
  assert.equal(files.get('theme/app/assets/css/main.css'), '@source "../../../../node_modules/plainpress/layers";')
  assert.ok(!files.has('theme/app/app.vue'))
})

test('a blog that looks different is not touched', () => {
  const without = path => blog().filter(file => file.path !== path)
  assert.throws(() => moveToNewName(without('package.json'), '0.23.0'))
  assert.throws(() => moveToNewName(without('nuxt.config.ts'), '0.23.0'))
  assert.throws(() => moveToNewName(moveToNewName(blog(), '0.23.0'), '0.23.0'))
})

test('every command follows, and one that is not understood stops the move', () => {
  const scripts = { a: 'npx gitpress --dir blog build', b: 'gitpress  build', c: 'node node_modules/nuxt-gitpress/scripts/x.mjs', d: 'echo && gitpress generate', e: 'gitpress', f: 'X=1 gitpress dev' }
  const with_ = scripts => blog().map(file => file.path === 'package.json' ? { ...file, text: json({ ...JSON.parse(file.text), scripts }) } : file)
  assert.ok(!moved(with_(scripts)).get('package.json').includes('gitpress'))
  assert.throws(() => moveToNewName(with_({ a: './node_modules/.bin/gitpress build' }), '0.23.0'))
  const other = { x: 'vercel link --project gitpress && git push gitpress main', y: 'npm run gitpress:x' }
  assert.deepEqual(JSON.parse(moved(with_(other)).get('package.json')).scripts, other)
  const host = command => `{ "buildCommand": "${command}", "redirects": [{ "source": "/a", "destination": "https://nuxt-gitpress.vercel.app/to-gitpress/" }] }`
  const files = moved([...blog(), { path: 'vercel.json', text: host('npx gitpress build --one-project') }])
  assert.equal(files.get('vercel.json'), host('npx plainpress build --one-project'))
})

test('a blog that cannot move still gets new versions', () => {
  const { dependencies } = JSON.parse(raisedBesideFormer(blog()[0].text, '0.24.0'))
  assert.deepEqual(dependencies, { 'nuxt-gitpress': '^0.22.0', 'zod': '^4.0.0', 'plainpress': '>=0.24.0' })
})

test('texts and images are never read for it', () => {
  for (const path of ['content/posts/a.md', 'content/demo.ts', 'public/script.js', 'README.md', 'node_modules/a/index.js']) assert.ok(!mayNameSoftware(path), path)
  for (const path of ['package.json', 'nuxt.config.ts', 'themes/own/nuxt.config.ts', 'theme/app/assets/css/main.css', '.claude/skills/port-wordpress-theme/SKILL.md']) assert.ok(mayNameSoftware(path), path)
})

test('unsaved work from before the new name is found', () => {
  const items = new Map([['gitpress:draft:post:en:a', 'old'], ['gitpress:draft:post:en:b', 'old'], ['plainpress:draft:post:en:b', 'new'], ['other', 'x']])
  const storage = { get length() { return items.size }, key: at => [...items.keys()][at] ?? null, getItem: key => items.get(key) ?? null, setItem: (key, value) => { items.set(key, value) }, removeItem: (key) => { items.delete(key) } }
  adoptFormerDrafts(storage)
  assert.equal(items.get(localDraftKey('post', 'en', 'a')), 'old')
  assert.equal(items.get(localDraftKey('post', 'en', 'b')), 'new')
  assert.ok(![...items.keys()].some(key => key.startsWith('gitpress:')))
  // Both are offered: which one is the better is for the writer to say.
  assert.deepEqual(localDraftKeys(storage, localDraftKey('post', 'en', 'b')).map(key => items.get(key)), ['new', 'old'])
  // The old window writes on: its newest text, not one copy per visit.
  for (const text of ['later', 'latest']) {
    items.set('gitpress:draft:post:en:b', text)
    adoptFormerDrafts(storage)
  }
  assert.deepEqual(localDraftKeys(storage, localDraftKey('post', 'en', 'b')).map(key => items.get(key)), ['new', 'latest'])
  const full = { ...storage, length: 1, key: () => 'gitpress:draft:post:en:c', getItem: key => items.get(key) ?? null, setItem: (key, value) => { if (key.startsWith('plain')) throw new Error('full'); items.set(key, value) }, removeItem: storage.removeItem }
  items.set('gitpress:draft:post:en:c', 'kept')
  adoptFormerDrafts(full)
  assert.equal(items.get('gitpress:draft:post:en:c'), 'kept')
})

const parent = mkdtempSync(join(tmpdir(), 'plainpress-former-'))
after(() => rmSync(parent, { recursive: true, force: true }))

test('the package with the old name gives a blog everything of the new one', async () => {
  const modules = join(parent, 'node_modules')
  mkdirSync(modules)
  const shell = join(modules, 'nuxt-gitpress')
  cpSync(join(root, 'packages', 'nuxt-gitpress'), shell, { recursive: true })
  symlinkSync(root, join(modules, 'plainpress'), 'junction')
  const old = await import(pathToFileURL(join(shell, 'index.mjs')))
  const now = await import('../index.mjs')
  assert.deepEqual(Object.keys(old).sort(), Object.keys(now).sort())
  // The folders a stylesheet may point at.
  for (const name of ['layers/core/nuxt.config.ts', 'themes/twenty-twenty-four', 'CHANGELOG.md']) assert.ok(existsSync(join(shell, name)), name)
  // A second build finds them in place.
  writeFileSync(join(parent, 'again.mjs'), 'import { layers } from "nuxt-gitpress"; console.log(layers().length)')
  assert.equal(execFileSync(process.execPath, [join(parent, 'again.mjs')], { encoding: 'utf8' }).trim(), '2')
  assert.match(execFileSync(process.execPath, [join(shell, 'bin', 'gitpress.mjs'), 'help'], { encoding: 'utf8' }), /plainpress new/)
})

test('every version of the new package is let through by the workflow of old blogs at once', () => {
  const shell = JSON.parse(read('packages/nuxt-gitpress/package.json'))
  assert.deepEqual(shell.gitpress.releaseAgeExclude, ['plainpress'])
  assert.match(shell.dependencies.plainpress, /^>=/)
})
