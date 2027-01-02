// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { deployPlan, domainPlan, isOneProject, projectName, quoteArg, repositoryOfRemote, withHostRedirect } from '../scripts/deploy-plan.mjs'

test('the repository is read from every form of a GitHub remote', () => {
  for (const address of ['git@github.com:someone/blog.git', 'https://github.com/someone/blog', 'https://github.com/someone/blog.git/', 'git@github-work:someone/blog.git', 'ssh://git@github.com/someone/blog.git', 'https://token@github.com/someone/blog.git']) {
    assert.equal(repositoryOfRemote(address), 'someone/blog', address)
  }
  assert.equal(repositoryOfRemote('git@gitlab.com:someone/blog.git'), undefined)
  assert.equal(repositoryOfRemote(''), undefined)
})

test('project names follow the rules of the host', () => {
  assert.equal(projectName(' My-Blog '), 'my-blog')
  assert.equal(projectName('my blog'), undefined)
  assert.equal(projectName('-blog'), undefined)
  assert.equal(projectName('a--b'), undefined)
})

test('a domain gets its second address', () => {
  assert.deepEqual(domainPlan('example.org'), { main: 'example.org', other: 'www.example.org' })
  assert.deepEqual(domainPlan('https://www.example.org/'), { main: 'www.example.org', other: 'example.org' })
  assert.deepEqual(domainPlan('blog.example.org'), { main: 'blog.example.org', other: undefined })
  assert.equal(domainPlan('not a domain'), undefined)
})

test('the redirect is written once and keeps what else is there', () => {
  const domain = domainPlan('example.org')
  const first = withHostRedirect({ framework: null, headers: [1], redirects: [{ source: '/old', destination: '/new' }] }, domain)
  assert.equal(first.redirects.length, 2)
  assert.deepEqual(first.redirects[1], { source: '/(.*)', has: [{ type: 'host', value: 'www.example.org' }], destination: 'https://example.org/$1', permanent: true })
  assert.deepEqual(withHostRedirect(first, domain), first)
  assert.deepEqual(first.headers, [1])
  const alone = { framework: null }
  assert.equal(withHostRedirect(alone, domainPlan('blog.example.org')), alone)
})

test('the plan sets up one project, the domain and three variables', () => {
  const steps = deployPlan({ project: 'blog', repository: 'someone/blog', domain: domainPlan('example.org') })
  assert.deepEqual(steps.filter(step => step.args[1] === 'create').map(step => step.args[2]), ['blog'])
  assert.deepEqual(steps.filter(step => step.connect).map(step => step.connect), ['blog'])
  assert.deepEqual(steps.filter(step => step.args[0] === 'domains').map(step => step.args[2]), ['example.org', 'www.example.org'])
  const variables = steps.filter(step => step.value)
  assert.deepEqual(variables.map(step => step.args[2]), ['NUXT_APP_SECRET', 'NUXT_OAUTH_GITHUB_CLIENT_ID', 'NUXT_EDITOR_APP_NAME'])
  assert.deepEqual(variables.map(step => step.args.includes('--sensitive')), [true, false, false])
  assert.ok(!variables.some(step => step.args.includes('--value')))
})

test('without a domain none is added', () => {
  assert.ok(!deployPlan({ project: 'blog', repository: 'someone/blog' }).some(step => step.args[0] === 'domains'))
})

test('a new blog is one project, one set up earlier is told apart', () => {
  const read = name => JSON.parse(readFileSync(new URL(`../template/${name}`, import.meta.url), 'utf8'))
  assert.equal(isOneProject(read('package.json')), true)
  assert.equal(isOneProject({ scripts: { build: 'plainpress generate' } }), false)
  assert.equal(isOneProject({}), false)
  // What the host has to know is in the repository, not in its settings.
  assert.equal(read('vercel.json').buildCommand, 'npm run build')
  assert.equal(read('vercel.json').ignoreCommand, 'node ignore-build.mjs')
})

test('arguments are quoted for a shell, and what cannot be is refused', () => {
  assert.equal(quoteArg('npm'), 'npm')
  assert.equal(quoteArg('npm run build'), '"npm run build"')
  assert.equal(quoteArg('git diff --quiet HEAD^ HEAD -- theme'), '"git diff --quiet HEAD^ HEAD -- theme"')
  for (const bad of ['a"b', 'a$b', 'a`b`', '%PATH%', 'a\nb']) assert.throws(() => quoteArg(bad))
})
