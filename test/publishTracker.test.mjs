import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SILENT_MS, afterReload, asideState, closeOutcome, dismissAside, endWithoutWord, followCommit, reportCommit, runningCommit, shownOutcome, wantDialog } from '../layers/editor/shared/utils/publishTracker.ts'

const none = { commits: [] }
/** Applies steps such as `follow a`, `want look`, `a building`, `x`. */
function run(steps, { open = false, now = 1000 } = {}) {
  return steps.reduce((tracker, step) => {
    const [first, second] = step.split(' ')
    if (first === 'follow') return followCommit(tracker, second, 0)
    if (first === 'want') return wantDialog(tracker, second)
    if (first === 'x') return dismissAside(tracker)
    return reportCommit(tracker, first, { state: second }, now, open)
  }, none)
}

test('an ordinary save shows itself once the host begins', () => {
  assert.equal(asideState(run(['follow a'])), undefined)
  assert.equal(asideState(run(['follow a', 'a building'])), 'building')
  assert.equal(asideState(run(['follow a', 'a building', 'a ready'])), 'ready')
  assert.equal(asideState(run(['follow a', 'a building', 'a failed'])), 'failed')
})

test('a change with a dialog is shown before the host begins', () => {
  assert.equal(asideState(run(['follow a', 'want look'])), 'building')
})

test('a draft leaves no trace', () => {
  assert.deepEqual(run(['follow a', 'a skipped']), { commits: [], outcome: undefined })
  assert.equal(asideState(run(['follow a', 'a building', 'a skipped'])), undefined)
})

test('a draft saved meanwhile does not hide what became of a build', () => {
  for (const end of ['ready', 'failed']) {
    assert.equal(asideState(run(['follow a', 'a building', 'follow b', 'b building', `a ${end}`, 'b skipped'])), end)
    assert.equal(asideState(run(['follow a', 'a building', 'follow b', `a ${end}`, 'b skipped'])), end)
    assert.equal(asideState(run(['follow a', 'a building', 'follow b', 'b skipped', `a ${end}`])), end)
  }
})

test('a failure stays until a newer build is through', () => {
  assert.equal(asideState(run(['follow a', 'a failed', 'follow b'])), 'failed')
  assert.equal(asideState(run(['follow a', 'a failed', 'follow b', 'b building'])), 'building')
  assert.equal(asideState(run(['follow a', 'a failed', 'follow b', 'b building', 'b skipped'])), 'failed')
  assert.equal(asideState(run(['follow a', 'a failed', 'follow b', 'b ready'])), 'ready')
  assert.equal(asideState(run(['follow a', 'a ready', 'follow b'])), undefined)
})

test('a newer build contains the older ones', () => {
  const tracker = run(['follow a', 'a building', 'follow b', 'b building', 'b ready'])
  assert.deepEqual(tracker.commits, [])
  assert.equal(asideState(tracker), 'ready')
})

test('closed by its X, only a failure is still reported', () => {
  assert.equal(asideState(run(['follow a', 'a building', 'x'])), undefined)
  assert.equal(asideState(run(['follow a', 'a building', 'x', 'a ready'])), undefined)
  assert.equal(asideState(run(['follow a', 'a building', 'x', 'a failed'])), 'failed')
  assert.equal(asideState(run(['follow a', 'a building', 'x', 'a failed', 'x'])), undefined)
  assert.equal(asideState(run(['follow a', 'a building', 'x', 'follow b', 'b building'])), 'building')
  assert.equal(asideState(run(['follow a', 'a failed', 'follow b', 'b building', 'x'])), 'failed')
})

test('a new version of the software is not forgotten over another save', () => {
  const tracker = run(['follow a', 'want software', 'follow b', 'b building', 'follow c', 'want look', 'c ready'])
  assert.equal(tracker.software, true)
  assert.equal(asideState(tracker), 'ready')
})

test('a host that says nothing is not asked for ever', () => {
  const late = { now: SILENT_MS + 1 }
  assert.deepEqual(run(['follow a', 'a waiting'], late).commits, [])
  assert.equal(run(['follow a', 'a waiting'], late).outcome, undefined)
  assert.equal(run(['follow a', 'a waiting'], { ...late, open: true }).outcome.state, 'silent')
  assert.equal(run(['follow a', 'a building', 'a waiting'], late).commits.length, 1)
  assert.equal(asideState(endWithoutWord(run(['follow a', 'a building']), 'forbidden', true)), undefined)
})

test('an outcome the dialog showed is not repeated at the edge', () => {
  assert.equal(asideState(closeOutcome(run(['follow a', 'want look', 'a ready'], { open: true }))), undefined)
  assert.equal(runningCommit(run(['follow a', 'want look', 'a ready'])), undefined)
})

test('the new version stays announced until the page is loaded anew', () => {
  const ready = run(['follow a', 'want software', 'a ready', 'follow b', 'b skipped'])
  assert.equal(asideState(ready), 'ready')
  assert.deepEqual(afterReload(ready), { commits: [] })
  assert.equal(afterReload(run(['follow a', 'want software', 'a building'])).software, true)
  const failed = afterReload(run(['follow a', 'want software', 'a failed']))
  assert.equal(failed.software, true)
  assert.equal(asideState(failed), 'failed')
  assert.equal(asideState(afterReload(run(['follow a', 'a ready']))), undefined)
})

test('a failure behind a closed display is shown as one', () => {
  assert.equal(shownOutcome(run(['follow a', 'a failed', 'follow b', 'b building'])), undefined)
  assert.equal(shownOutcome(run(['follow a', 'a failed', 'follow b', 'b building', 'x'])).state, 'failed')
})

test('closed is the build that was shown, not one that follows', () => {
  assert.equal(asideState(run(['follow a', 'a building', 'follow b', 'x', 'b building'])), 'building')
})
