import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, test } from 'node:test'

const script = fileURLToPath(new URL('../template/ignore-build.mjs', import.meta.url))
const dir = mkdtempSync(join(tmpdir(), 'plainpress-ignore-'))
after(() => rmSync(dir, { recursive: true, force: true }))

const git = (...args) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.org', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()

/** Commits one file and returns the commit. */
function commit(path, text) {
  mkdirSync(dirname(join(dir, path)), { recursive: true })
  writeFileSync(join(dir, path), text)
  git('add', '.')
  git('commit', '-qm', path)
  return git('rev-parse', 'HEAD')
}

/** Whether Vercel would build, given the state it deployed last. */
function builds(deployed, ...args) {
  const env = { ...process.env, VERCEL_GIT_PREVIOUS_SHA: deployed ?? '' }
  const { status } = spawnSync(process.execPath, [script, ...args], { cwd: dir, env })
  assert.ok(status === 0 || status === 1)
  return status === 1
}

git('init', '-q')
const start = commit('package.json', '{}')
const draft = '---\ntitle: A\ndraft: true\n---\n'

test('a draft builds neither the site nor the administration', () => {
  commit('content/posts/a.md', draft)
  assert.equal(builds(start), false)
  assert.equal(builds(start, '--admin'), false)
})

test('a draft in another language does not build the site', () => {
  const before = git('rev-parse', 'HEAD')
  commit('content/en/posts/a.md', draft)
  assert.equal(builds(before), false)
  commit('content/pt-br/posts/a.md', draft)
  assert.equal(builds(before), false)
})

test('a published post builds the site only', () => {
  const before = git('rev-parse', 'HEAD')
  commit('content/posts/b.md', '---\ntitle: B\n---\n')
  assert.equal(builds(before), true)
  assert.equal(builds(before, '--admin'), false)
})

test('an update whose build was overtaken by a post still reaches the administration', () => {
  const before = git('rev-parse', 'HEAD')
  commit('package-lock.json', '{}')
  commit('content/posts/c.md', draft)
  assert.equal(builds(before, '--admin'), true)
})

test('the settings and the theme build the administration', () => {
  for (const path of ['content/settings.yml', 'theme/app/app.config.ts', 'themes/own/nuxt.config.ts', 'nuxt.config.ts', 'app/components/SiteTitle.vue', 'modules/own.ts']) {
    const before = git('rev-parse', 'HEAD')
    commit(path, 'x')
    assert.equal(builds(before, '--admin'), true, path)
  }
})

test('files that only accompany the blog do not build the administration', () => {
  for (const path of ['README.md', '.github/workflows/update.yml', 'ignore-build.mjs', 'content/categories.yml', 'public/images/icon.svg']) {
    const before = git('rev-parse', 'HEAD')
    commit(path, 'x')
    assert.equal(builds(before, '--admin'), false, path)
  }
})

test('it is built if the state shown last is not at hand', () => {
  commit('content/posts/d.md', draft)
  assert.equal(builds('0123456789012345678901234567890123456789', '--admin'), true)
  assert.equal(builds('0123456789012345678901234567890123456789'), true)
})

test('the release of the changes of others builds the site alone', () => {
  const before = commit('content/posts/e.md', draft)
  commit('publishing.json', '{ "everyone": false, "released": "2026-12-30T12:00:00.000Z" }')
  assert.equal(builds(before), true)
  assert.equal(builds(before, '--admin'), false)
})
