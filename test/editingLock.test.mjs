// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LAPSE_MS, readReport, reportEditing } from '../layers/editor/shared/utils/editingLock.ts'

const FILE = 'content/posts/a.md'

/** A server, and editors that remember its last answer as the real ones do. */
function server() {
  let claims = new Map()
  let now = 1_000_000
  return {
    restart: () => { claims = new Map() },
    wait: (ms) => { now += ms },
    editor(login, window = login) {
      let last = {}
      let other
      return (action = 'claim', file = FILE) => {
        const answer = reportEditing(claims, { file, window, action, since: last.since, seen: last.seen, ...(action === 'take' ? { over: other?.since } : {}) }, login, now)
        if (answer.mine) last = answer
        other = answer.holder
        if (!other) return answer
        // The rank is for the next take-over only.
        const { since, ...holder } = other
        assert.equal(typeof since, 'number')
        return { ...answer, holder }
      }
    }
  }
}

test('the first one edits, the second one learns who it is', () => {
  const { editor } = server()
  const [ann, bob] = [editor('ann'), editor('bob')]
  assert.equal(ann().mine, true)
  assert.deepEqual(bob(), { mine: false, holder: { login: 'ann', self: false } })
  assert.equal(ann().mine, true)
  assert.equal(bob('claim', 'content/posts/b.md').mine, true)
})

test('the same account in another window is told apart', () => {
  const { editor } = server()
  editor('ann', 'one')()
  assert.deepEqual(editor('ann', 'two')(), { mine: false, holder: { login: 'ann', self: true } })
})

test('who is done makes room, and only for what is their own', () => {
  const { editor } = server()
  const [ann, bob] = [editor('ann'), editor('bob')]
  ann()
  bob('release')
  assert.equal(bob().mine, false)
  ann('release')
  assert.deepEqual(bob('look'), { mine: false })
  assert.equal(bob().mine, true)
})

test('without a sign of life a claim lapses', () => {
  const { editor, wait } = server()
  const [ann, bob] = [editor('ann'), editor('bob')]
  ann()
  wait(LAPSE_MS)
  assert.equal(bob().mine, false)
  wait(1)
  assert.equal(bob().mine, true)
})

test('a computer that wakes up does not throw out who came meanwhile', () => {
  const { editor, wait } = server()
  const [ann, bob] = [editor('ann'), editor('bob')]
  ann()
  wait(LAPSE_MS + 1)
  bob()
  wait(1000)
  assert.deepEqual(ann(), { mine: false, holder: { login: 'bob', self: false } })
  assert.equal(bob().mine, true)
})

test('whoever takes over keeps it, also after a restart', () => {
  const { editor, wait, restart } = server()
  const [ann, bob] = [editor('ann'), editor('bob')]
  ann()
  wait(1000)
  assert.equal(bob('take').mine, true)
  assert.equal(ann().mine, false)
  restart()
  // The one before reports first, and gives way as soon as the other does.
  ann()
  assert.equal(bob().mine, true)
  assert.equal(ann().mine, false)
  assert.equal(ann('take').mine, true)
  assert.equal(bob().mine, false)
})

test('after a restart the older claim wins', () => {
  const { editor, wait, restart } = server()
  const [ann, bob] = [editor('ann'), editor('bob')]
  ann()
  wait(20_000)
  restart()
  assert.equal(bob().mine, true)
  assert.equal(ann().mine, true)
  assert.equal(bob().mine, false)
})

test('so does whoever takes over from a server that has just forgotten the other one', () => {
  const { editor, wait, restart } = server()
  const [ann, bob] = [editor('ann'), editor('bob')]
  ann()
  wait(20_000)
  bob()
  restart()
  assert.equal(bob('take').mine, true)
  assert.deepEqual(ann(), { mine: false, holder: { login: 'bob', self: false } })
  assert.equal(bob().mine, true)
})

test('a report that is none is not read', () => {
  for (const body of [undefined, null, 'x', {}, { file: FILE, window: 'a' }, { file: FILE, window: 'a', action: 'steal' }, { file: 'x'.repeat(501), window: 'a', action: 'claim' }, { file: [], window: 'a', action: 'claim' }]) {
    assert.equal(readReport(body), undefined)
  }
  assert.deepEqual(readReport({ file: FILE, window: 'a', action: 'claim', since: 'x', more: 1 }), { file: FILE, window: 'a', action: 'claim' })
})
