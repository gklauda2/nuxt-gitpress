// node --test test/
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

const parent = mkdtempSync(join(tmpdir(), 'gitpress-new-'))
after(() => rmSync(parent, { recursive: true, force: true }))

test('a new blog is complete and does not claim the address of the example', () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('../bin/gitpress.mjs', import.meta.url)), 'new', 'My Blog'], { cwd: parent })
  const read = name => readFileSync(join(parent, 'My Blog', name), 'utf8')
  const settings = read('content/settings.yml')
  assert.match(settings, /^url: ''$/m)
  assert.match(settings, /^title: ./m)
  assert.equal(JSON.parse(read('package.json')).name, 'my-blog')
  for (const name of ['.gitignore', '.gitattributes', '.env.example', 'vercel.json']) assert.ok(existsSync(join(parent, 'My Blog', name)), name)
})
