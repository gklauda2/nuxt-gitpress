// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { leavesRepository, REPOSITORY_ALIAS, withRepository } from '../layers/editor/shared/utils/repositoryAlias.ts'

const REPO = 'someone/blog'

test('the alias in a path becomes the repository', () => {
  assert.equal(withRepository(`/repos/${REPOSITORY_ALIAS}/contents/a.md?ref=main`, undefined, REPO).path, '/repos/someone/blog/contents/a.md?ref=main')
  assert.equal(withRepository(`/repos/${REPOSITORY_ALIAS}`, undefined, REPO).path, '/repos/someone/blog')
})

test('other paths stay as they are', () => {
  assert.equal(withRepository('/user', undefined, REPO).path, '/user')
  assert.equal(withRepository('/repos/other/thing/contents/a.md', undefined, REPO).path, '/repos/other/thing/contents/a.md')
  assert.equal(withRepository(`/repos/${REPOSITORY_ALIAS}x/contents`, undefined, REPO).path, `/repos/${REPOSITORY_ALIAS}x/contents`)
})

test('a query names the configured repository, whatever was sent', () => {
  const sent = JSON.stringify({ query: 'q', variables: { owner: 'other', name: 'thing', expression: 'main:content' } })
  const { path, body } = withRepository('/graphql', sent, REPO)
  assert.equal(path, '/graphql')
  assert.deepEqual(JSON.parse(body), { query: 'q', variables: { owner: 'someone', name: 'blog', expression: 'main:content' } })
})

test('a query without repository variables is passed on unchanged', () => {
  const sent = JSON.stringify({ query: '{ viewer { login } }' })
  assert.equal(withRepository('/graphql', sent, REPO).body, sent)
})

test('an unreadable query is refused', () => {
  assert.throws(() => withRepository('/graphql', '{not json', REPO))
})

test('the body of a writing call is not touched', () => {
  const sent = JSON.stringify({ message: 'm', content: 'abc', owner: 'x' })
  assert.equal(withRepository(`/repos/${REPOSITORY_ALIAS}/contents/a.md`, sent, REPO).body, sent)
})

test('no path leads out of the repository', () => {
  for (const path of ['/repos/someone/blog/../other', '/repos/someone/blog/..', '/repos/someone/blog/%2e%2e/other', '/repos/someone/blog/.%2E/x', '/repos/someone/blog\\..\\x', '/repos/someone/blog/..%2F..%2Fx', '/repos/someone/blog/contents/a%2F..%2Fx.json']) assert.ok(leavesRepository(path), path)
  for (const path of ['/repos/someone/blog/compare/abc...def', '/repos/someone/blog/contents/a..b.md']) assert.ok(!leavesRepository(path), path)
})
