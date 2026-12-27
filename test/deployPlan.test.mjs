// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deployPlan, domainPlan, projectName, quoteArg, repositoryOfRemote, withHostRedirect } from '../scripts/deploy-plan.mjs'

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

test('the plan sets up two projects, the domain and four variables', () => {
  const steps = deployPlan({ publicProject: 'blog', adminProject: 'bladmin', repository: 'someone/blog', domain: domainPlan('example.org') })
  assert.deepEqual(steps.slice(0, 2).map(step => step.args), [['project', 'create', 'blog'], ['project', 'create', 'bladmin']])
  const settings = steps.filter(step => step.args[1] === 'update')
  assert.ok(settings[0].args.includes('.output/public'))
  assert.ok(!settings[1].args.includes('--output-directory'))
  assert.ok(settings[1].args.includes('npm run build:admin'))
  assert.deepEqual(steps.filter(step => step.connect).map(step => step.connect), ['blog', 'bladmin'])
  assert.deepEqual(steps.filter(step => step.args[0] === 'domains').map(step => step.args[2]), ['example.org', 'www.example.org'])
  const variables = steps.filter(step => step.secret)
  assert.deepEqual(variables.map(step => step.args[2]), ['NUXT_EDITOR_REPOSITORY', 'NUXT_APP_SECRET', 'NUXT_OAUTH_GITHUB_CLIENT_ID', 'NUXT_OAUTH_GITHUB_CLIENT_SECRET'])
  for (const step of variables) assert.ok(step.args.includes('bladmin') && !step.args.includes('--value'))
})

test('no value of a variable is ever an argument', () => {
  const steps = deployPlan({ publicProject: 'blog', adminProject: 'bladmin', repository: 'someone/blog' })
  assert.ok(!steps.some(step => step.args[0] === 'domains'))
  assert.ok(!steps.filter(step => step.secret).some(step => step.args.includes('someone/blog')))
})

test('arguments are quoted for a shell, and what cannot be is refused', () => {
  assert.equal(quoteArg('npm'), 'npm')
  assert.equal(quoteArg('npm run build'), '"npm run build"')
  assert.equal(quoteArg('git diff --quiet HEAD^ HEAD -- theme'), '"git diff --quiet HEAD^ HEAD -- theme"')
  for (const bad of ['a"b', 'a$b', 'a`b`', '%PATH%', 'a\nb']) assert.throws(() => quoteArg(bad))
})
