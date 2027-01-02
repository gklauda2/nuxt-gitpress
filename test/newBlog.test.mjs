// node --test test/
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const parent = mkdtempSync(join(tmpdir(), 'plainpress-new-'))
after(() => rmSync(parent, { recursive: true, force: true }))

test('a new blog is complete and does not claim the address of the example', () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('../bin/plainpress.mjs', import.meta.url)), 'new', 'My Blog'], { cwd: parent })
  const read = name => readFileSync(join(parent, 'My Blog', name), 'utf8')
  const settings = read('content/settings.yml')
  assert.match(settings, /^url: ''$/m)
  assert.match(settings, /^title: ./m)
  assert.equal(JSON.parse(read('package.json')).name, 'my-blog')
  for (const name of ['.gitignore', '.gitattributes', '.env.example', 'vercel.json']) assert.ok(existsSync(join(parent, 'My Blog', name)), name)
})

test('a new blog and an older one point to the skills of the package', () => {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const plainpress = (...args) => execFileSync(process.execPath, [join(root, 'bin', 'plainpress.mjs'), ...args], { cwd: parent, stdio: 'pipe' })
  plainpress('new', 'fresh')
  mkdirSync(join(parent, 'older'))
  writeFileSync(join(parent, 'older', 'nuxt.config.ts'), '')
  plainpress('skills', '--dir', 'older')
  assert.throws(() => plainpress('skills', '--dir', 'nowhere'))

  // What somebody has changed is kept.
  const own = join(parent, 'fresh', '.claude', 'skills', 'port-wordpress-theme', 'SKILL.md')
  const pointerText = readFileSync(own, 'utf8')
  writeFileSync(own, `${pointerText}\nMine.\n`)
  plainpress('skills', '--dir', 'fresh')
  assert.match(readFileSync(own, 'utf8'), /\nMine\.\n$/)

  for (const [blog, folder] of [['fresh', '.claude'], ['fresh', '.agents'], ['older', '.claude'], ['older', '.agents']]) {
    const pointer = readFileSync(join(parent, blog, folder, 'skills', 'port-wordpress-theme', 'SKILL.md'), 'utf8')
    const [, path] = /`node_modules\/plainpress\/([^`]+)`/.exec(pointer)
    const skill = readFileSync(join(root, path), 'utf8')
    const head = text => /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)[1]
    assert.match(head(pointer), /^name: port-wordpress-theme$/m)
    assert.match(head(skill), /^name: port-wordpress-theme$/m)
  }
})

test('what the skill refers to is there', () => {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const skill = readFileSync(join(root, 'skills/port-wordpress-theme/SKILL.md'), 'utf8')
  const readme = readFileSync(join(root, 'README.md'), 'utf8')
  const prompt = readFileSync(join(root, 'layers/editor/assets/theme-prompt.md'), 'utf8')
  for (const [, path] of skill.matchAll(/`<package>\/([^`]+)`/g)) assert.ok(existsSync(join(root, path)), path)
  for (const heading of ['Themes', 'Creating a theme']) assert.ok(readme.includes(`\n## ${heading}\n`), heading)
  for (const heading of ['The parts in `ui`', 'Rules for classes', 'Rules for readable pages']) assert.ok(prompt.includes(`\n## ${heading}\n`), heading)
  for (const name of ['twenty-twenty-four', 'twenty-twelve', 'graphene', 'hiero', 'mh-magazine', 'baskerville']) assert.ok(existsSync(join(root, 'themes', name)), name)
})
