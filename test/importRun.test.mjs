// node --test test/
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parse } from 'yaml'
import { IMPORT_BRANCH, importFiles, importPartPath, importState } from '../layers/editor/shared/utils/importRun.ts'

const workflow = readFileSync(new URL('../layers/editor/app/assets/import.yml', import.meta.url), 'utf8')
const said = (description, more = {}) => importState([{ context: 'Vercel', description: 'done posts=1' }, { context: 'gitpress-import', description, target_url: 'https://github.example/run', ...more }])

test('the branch of an import carries the workflow, the order and no preview build', () => {
  const files = new Map(importFiles({ workflow, dir: '', branch: 'main', message: 'Blog "imported"', vercel: '{"framework":null,"git":{"x":1}}' }).map(file => [file.path, file.text]))
  assert.deepEqual([...files.keys()], ['.github/workflows/gitpress-import.yml', 'vercel.json', 'gitpress-import/start.json'])
  assert.deepEqual(JSON.parse(files.get('vercel.json')), { framework: null, git: { deploymentEnabled: false } })
  assert.deepEqual(JSON.parse(files.get('gitpress-import/start.json')), { branch: 'main', dir: '', message: 'Blog "imported"' })

  const { on, permissions, jobs } = parse(files.get('.github/workflows/gitpress-import.yml'))
  assert.deepEqual(on.push.branches, [IMPORT_BRANCH])
  assert.deepEqual(permissions, {})
  assert.deepEqual(jobs.import.permissions, { contents: 'write', statuses: 'write' })
  // Only the steps that report and commit are handed the token.
  assert.deepEqual(jobs.import.steps.filter(step => step.env?.GH_TOKEN).map(step => step.name), ['Import', 'Say that it did not even begin'])
  assert.ok(!files.get('.github/workflows/gitpress-import.yml').includes('__DIR__'))
})

test('a blog in a folder of its repository is found there', () => {
  const files = importFiles({ workflow, dir: 'sites/blog/', branch: 'main', message: 'x', vercel: 'broken' })
  assert.equal(files[1].path, 'sites/blog/vercel.json')
  assert.ok(files[0].text.includes('node "sites/blog/node_modules/nuxt-gitpress/scripts/import-github.mjs"'))
})

test('the parts of the export stay in order', () => {
  assert.deepEqual([importPartPath(0), importPartPath(12), importPartPath(100)].sort(), ['gitpress-import/part-000', 'gitpress-import/part-012', 'gitpress-import/part-100'])
})

test('the administration understands what the run reports', () => {
  assert.deepEqual(importState([]), { step: 'waiting' })
  assert.deepEqual(importState([{ context: 'Vercel', description: 'x' }]), { step: 'waiting' })
  const address = 'https://github.example/run'
  assert.deepEqual(said('reading'), { step: 'reading', address })
  assert.deepEqual(said('files done=12 of=300'), { step: 'files', done: 12, of: 300, address })
  assert.deepEqual(said('done posts=4 pages=1 files=3 missing=2 skipped=1 commit=abc'), { step: 'done', posts: 4, pages: 1, files: 3, missing: 2, skipped: 1, commit: 'abc', address })
  assert.deepEqual(said('failed reason=offline'), { step: 'failed', reason: 'offline', address })
  assert.deepEqual(said('failed reason=whatever'), { step: 'failed', reason: 'error', address })
  assert.deepEqual(said('', { target_url: 'javascript:alert(1)' }), { step: 'failed', reason: 'error', address: undefined })
})
