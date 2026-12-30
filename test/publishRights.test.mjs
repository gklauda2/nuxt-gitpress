// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { everyonePublishes, gitPerson, makesCommit, mayPublish, withPeople, writesRights } from '../layers/editor/shared/utils/publishRights.ts'
import { changeShows, commitsOfOthers } from '../layers/editor/shared/utils/waitingChanges.ts'

const FILE = 'publishing.json'
const REPO = '/repos/someone/blog'
const writes = (path, body) => writesRights(path, body && JSON.stringify(body), FILE)

test('only a clear yes lets everyone publish', () => {
  assert.equal(everyonePublishes('{ "everyone": true }'), true)
  for (const text of [undefined, '', '{', 'null', '[]', '{ "everyone": "true" }', '{ "everyone": false }']) assert.equal(everyonePublishes(text), false)
})

test('who may publish', () => {
  const rights = { limited: true, everyone: false, owner: 'ann', isOwner: false }
  assert.equal(mayPublish(rights), false)
  assert.equal(mayPublish({ ...rights, isOwner: true }), true)
  assert.equal(mayPublish({ ...rights, everyone: true }), true)
  assert.equal(mayPublish({ ...rights, limited: false }), true)
})

test('the file of the owner is recognized however it is written', () => {
  assert.ok(writes(`${REPO}/contents/publishing.json`))
  assert.ok(writes(`${REPO}/contents/Publishing.json`))
  assert.ok(writes(`${REPO}/contents//publishing%2Ejson?x=1`))
  assert.ok(writes(`${REPO}/contents/./publishing.json`))
  assert.ok(!writes(`${REPO}/contents/content/publishing.json`))
  assert.ok(!writes(`${REPO}/contents/content/posts/a.md`, { content: 'publishing.json' }))
  assert.ok(writes(`${REPO}/git/trees`, { tree: [{ path: 'content/a.md' }, { path: 'publishing.json', sha: null }] }))
  assert.ok(!writes(`${REPO}/git/trees`, { tree: [{ path: 'content/a.md' }] }))
  assert.ok(writesRights(`${REPO}/git/trees`, JSON.stringify({ tree: [{ path: 'blog', type: 'tree' }] }), 'blog/publishing.json'))
})

test('a query may name anything, a mutation is none of ours', () => {
  assert.ok(!writes('/graphql', { query: 'query($path: String!) { a }', variables: { path: 'posts/mutation.md' } }))
  assert.ok(writes('/graphql', { query: 'mutation($input: X!) { createCommitOnBranch(input: $input) { a } }' }))
})

test('the requests that make a commit', () => {
  assert.ok(makesCommit('PUT', `${REPO}/contents/a.md`))
  assert.ok(makesCommit('DELETE', `${REPO}/contents/a.md`))
  assert.ok(makesCommit('POST', `${REPO}/git/commits`))
  assert.ok(!makesCommit('POST', `${REPO}/git/trees`))
  assert.ok(!makesCommit('PATCH', `${REPO}/git/refs/heads/main`))
})

test('nobody passes for the owner by themselves', () => {
  const sent = JSON.stringify({ message: 'x', author: { name: 'ann' }, committer: { name: 'ann' } })
  assert.deepEqual(JSON.parse(withPeople(sent)), { message: 'x' })
  const people = { author: gitPerson('ann', 7), committer: gitPerson('bob') }
  assert.deepEqual(JSON.parse(withPeople(sent, people)), {
    message: 'x',
    author: { name: 'ann', email: '7+ann@users.noreply.github.com' },
    committer: { name: 'bob', email: 'bob@users.noreply.github.com' }
  })
})

test('what waits begins after the last commit of the owner', () => {
  const commit = (sha, login) => ({ sha, message: `${sha}\n\nmore`, login, name: login ?? 'someone' })
  assert.deepEqual(commitsOfOthers([commit('c', 'bob'), commit('b'), commit('a', 'Ann')], 'ann'), {
    waiting: [{ sha: 'c', message: 'c', name: 'bob' }, { sha: 'b', message: 'b', name: 'someone' }],
    since: 'a'
  })
  assert.deepEqual(commitsOfOthers([commit('a', 'ann'), commit('b', 'bob')], 'ann').waiting, [])
  assert.equal(commitsOfOthers([], 'ann').since, undefined)
})

test('a draft and a new upload are not on the site', () => {
  const change = (filename, status, patch) => changeShows({ filename, status, patch }, 'public')
  assert.equal(change('public/uploads/2026/12/a.avif', 'added'), 'no')
  assert.equal(change('public/uploads/2026/12/a.avif', 'removed'), 'yes')
  assert.equal(change('content/posts/a.md', 'modified', '+text'), 'unless-draft')
  assert.equal(change('content/posts/a.md', 'modified'), 'yes')
  assert.equal(change('content/posts/a.md', 'removed', '-title: x\n-draft: true\n-text'), 'no')
  assert.equal(change('content/posts/a.md', 'removed', '-title: x'), 'yes')
  assert.equal(change('content/pages/b.md', 'renamed'), 'unless-draft')
  assert.equal(change('content/posts/a.md', 'added', '+draft: true'), 'unless-draft')
  assert.equal(change('content/posts/a.md', 'modified', ' title: x\n+draft: true\n text'), 'yes')
  assert.equal(change('content/settings.yml', 'modified'), 'yes')
})
