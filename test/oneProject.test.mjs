// node --test test/
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { ADMIN_NAMES, buildOneProject, mergedConfig, repositoryOfHost } from '../scripts/one-project.mjs'

const site = mkdtempSync(join(tmpdir(), 'gitpress-one-'))
after(() => rmSync(site, { recursive: true, force: true }))

function write(path, text = path) {
  const file = join(site, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text)
}
const read = path => readFileSync(join(site, '.vercel/output', path), 'utf8')

const ADMIN_CONFIG = {
  version: 3,
  routes: [
    { handle: 'filesystem' },
    { src: '/admin/login', dest: '/login' },
    { src: '/(.*)', dest: '/__fallback' }
  ]
}

/** Stands in for the two builds and notes what ran. */
function fakeBuilds() {
  const ran = []
  return {
    ran,
    nuxi(command, env) {
      ran.push({ command, env })
      if (command === 'build') {
        write('.vercel/output/config.json', JSON.stringify(ADMIN_CONFIG))
        write('.vercel/output/functions/__fallback.func/index.mjs')
        write('.vercel/output/functions/login.func/index.mjs')
        write('.vercel/output/static/admin/_nuxt/editor.js')
        write('.vercel/output/static/admin/uploads/a.avif')
        write('.vercel/output/static/admin/media/song.mp3')
      }
      else {
        write('.output/public/index.html', 'the blog')
        write('.output/public/404.html')
        write('.output/public/uploads/a.avif')
        write('.output/public/admin/index.html', 'a page of the blog')
      }
    }
  }
}

function build(env = {}) {
  const builds = fakeBuilds()
  buildOneProject({ site, version: '1.0.0', nuxi: builds.nuxi, env, log: () => {} })
  return builds.ran
}

test('site and administration end up in one folder', () => {
  write('nuxt.config.ts')
  write('content/settings.yml', 'title: One')
  write('public/uploads/a.avif')
  const ran = build({ VERCEL_GIT_PROVIDER: 'github', VERCEL_GIT_REPO_OWNER: 'someone', VERCEL_GIT_REPO_SLUG: 'blog' })

  assert.deepEqual(ran.map(step => step.command), ['build', 'generate'])
  assert.equal(ran[0].env.BLOG_REPOSITORY, 'someone/blog')
  assert.equal(read('static/index.html'), 'the blog')
  assert.ok(existsSync(join(site, '.vercel/output/static/admin/_nuxt/editor.js')))
  assert.ok(existsSync(join(site, '.vercel/output/functions/__fallback.func/index.mjs')))
  // The images are there once, the function has one name, and a page of the
  // blog does not take the place of the administration.
  for (const path of ['static/admin/uploads', 'functions/login.func', 'static/admin/index.html']) {
    assert.ok(!existsSync(join(site, '.vercel/output', path)), path)
  }
})

test('a post does not build the administration again, its settings do', () => {
  const env = { NUXT_EDITOR_REPOSITORY: 'someone/other' }
  const first = build(env)[0].env.BLOG_APP_SECRET
  write('content/posts/new.md')
  assert.deepEqual(build(env).map(step => step.command), ['generate'])
  assert.equal(read('static/admin/_nuxt/editor.js'), '.vercel/output/static/admin/_nuxt/editor.js')

  write('content/settings.yml', 'title: Two')
  const again = build(env)
  assert.deepEqual(again.map(step => step.command), ['build', 'generate'])
  // Nobody is signed out by it.
  assert.match(first, /^[0-9a-f]{64}$/)
  assert.equal(again[0].env.BLOG_APP_SECRET, first)
})

test('without a repository a post is part of the administration', () => {
  build()
  assert.deepEqual(build().map(step => step.command), ['generate'])
  write('content/posts/another.md')
  assert.deepEqual(build().map(step => step.command), ['build', 'generate'])
})

test('whatever the administration may be made of builds it again', () => {
  const env = { NUXT_EDITOR_REPOSITORY: 'someone/blog' }
  build(env)
  for (const path of ['app/components/SiteTitle.vue', 'modules/own.ts', 'looks/mine/nuxt.config.ts', 'helper.ts']) {
    write(path)
    assert.deepEqual(build(env).map(step => step.command), ['build', 'generate'], path)
  }
  // Not what a build leaves behind, nor texts and images.
  for (const path of ['dist/index.html', '.nuxt/a.ts', 'README.md', 'content/pages/a.md', 'public/uploads/b.avif']) {
    write(path)
    assert.deepEqual(build(env).map(step => step.command), ['generate'], path)
  }
})

test('without a repository the host builds nothing, but for a demo', () => {
  assert.throws(() => build({ VERCEL: '1' }), /NUXT_EDITOR_REPOSITORY/)
  assert.throws(() => build({ VERCEL: '1', VERCEL_GIT_PROVIDER: 'gitlab', VERCEL_GIT_REPO_OWNER: 'someone', VERCEL_GIT_REPO_SLUG: 'blog' }), /NUXT_EDITOR_REPOSITORY/)
  assert.ok(build({ VERCEL: '1', BLOG_DEMO: '1' }).length)
  assert.ok(build({ VERCEL: '1', NUXT_EDITOR_REPOSITORY: 'someone/blog' }).length)
})

test('public files do not take the place of a screen', () => {
  write('public/media/song.mp3')
  build({ NUXT_EDITOR_REPOSITORY: 'someone/names' })
  const { routes } = JSON.parse(read('config.json'))
  const sources = routes.map(route => route.src)
  assert.ok(sources.includes('^/admin/uploads(/.*)?$'))
  assert.ok(!sources.includes('^/admin/media(/.*)?$'))
  // They are served from the folder of the administration instead.
  assert.ok(existsSync(join(site, '.vercel/output/static/admin/media/song.mp3')))
})

test('every screen of the administration keeps its name', () => {
  const pages = readdirSync(fileURLToPath(new URL('../layers/editor/app/pages', import.meta.url))).map(name => name.replace(/\.vue$/, ''))
  const folders = ['api', 'routes'].flatMap(name => name === 'api' ? [name] : readdirSync(fileURLToPath(new URL('../layers/editor/server/routes', import.meta.url))))
  for (const name of [...pages.filter(name => name !== 'index'), ...folders]) assert.ok(ADMIN_NAMES.includes(name), name)
})

test('a demo has no repository, whatever is set', () => {
  const ran = build({ BLOG_DEMO: '1', NUXT_EDITOR_REPOSITORY: 'someone/blog', VERCEL_GIT_PROVIDER: 'github', VERCEL_GIT_REPO_OWNER: 'someone', VERCEL_GIT_REPO_SLUG: 'blog' })
  assert.equal(ran[0].command, 'build')
  assert.equal(ran[0].env.BLOG_REPOSITORY, '')
})

test('a secret from the variables of the project is not written into the build', () => {
  assert.equal(build({ NUXT_APP_SECRET: 'x'.repeat(40) })[0].env.BLOG_APP_SECRET, '')
})

test('the function answers under /admin only', () => {
  const { routes } = mergedConfig(ADMIN_CONFIG, ['favicon.ico'])
  const answers = path => routes.find(route => route.src && new RegExp(route.src).test(path))
  assert.equal(answers('/admin').headers.Location, '/admin/')
  assert.equal(answers('/admin/post/a').dest, '/__fallback')
  assert.equal(answers('/admin/favicon.ico').dest, '/favicon.ico$1')
  assert.equal(answers('/administration').status, 404)
  assert.equal(answers('/anything').dest, '/404.html')
})

test('an unknown form of the build is refused', () => {
  assert.throws(() => mergedConfig({ routes: [{ handle: 'filesystem' }] }), /unknown form/)
  assert.throws(() => mergedConfig({ routes: [{ src: '/(.*)', dest: '/__fallback' }] }), /unknown form/)
})

test('the repository is known from the host, for GitHub only', () => {
  const env = { VERCEL_GIT_REPO_OWNER: 'someone', VERCEL_GIT_REPO_SLUG: 'blog' }
  assert.equal(repositoryOfHost({ ...env, VERCEL_GIT_PROVIDER: 'github' }), 'someone/blog')
  assert.equal(repositoryOfHost({ ...env, VERCEL_GIT_PROVIDER: 'gitlab' }), '')
  assert.equal(repositoryOfHost({}), '')
})
