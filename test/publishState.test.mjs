import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildAddress, buildSeconds, clockTime, failureReason, publishState } from '../layers/editor/shared/utils/publishState.ts'

const done = { state: 'success', description: 'Deployment has completed' }
const running = { state: 'pending', description: 'Vercel is deploying your app' }
const ignored = { state: 'success', description: 'Canceled by Ignored Build Step' }

test('the state follows what the host reported', () => {
  assert.equal(publishState([]), 'waiting')
  assert.equal(publishState([running]), 'building')
  assert.equal(publishState([done]), 'ready')
  assert.equal(publishState([{ state: 'failure', description: 'Deployment has failed' }]), 'failed')
  assert.equal(publishState([{ state: 'error', description: 'Deployment has failed' }]), 'failed')
})

test('a build that was left out is neither a success nor a failure', () => {
  assert.equal(publishState([ignored]), 'skipped')
  assert.equal(publishState([{ state: 'failure', description: 'Deployment was canceled' }]), 'skipped')
})

test('with two projects the slower one decides', () => {
  assert.equal(publishState([done, running]), 'building')
  assert.equal(publishState([done, ignored]), 'ready')
  assert.equal(publishState([done, { state: 'failure', description: 'Deployment has failed' }]), 'failed')
})

test('only a safe address is offered', () => {
  assert.equal(buildAddress([{ ...running, target_url: 'https://vercel.com/a/b' }]), 'https://vercel.com/a/b')
  assert.equal(buildAddress([{ ...running, target_url: 'javascript:alert(1)' }]), undefined)
  assert.equal(buildAddress([]), undefined)
})

const at = (status, time, context = 'Vercel') => ({ ...status, context, created_at: `2026-12-30T${time}Z` })

test('how long a build took comes from what the host reported', () => {
  assert.equal(buildSeconds([at(done, '02:18:04'), at(running, '02:16:43')]), 81)
  assert.equal(buildSeconds([at(done, '02:18:04'), at(running, '02:17:00'), at(running, '02:16:43')]), 81)
  assert.equal(buildSeconds([]), undefined)
  assert.equal(buildSeconds([at(done, '02:18:04')]), undefined)
  assert.equal(buildSeconds([at(running, '02:16:43')]), undefined)
  assert.equal(buildSeconds([at(ignored, '02:18:04'), at(running, '02:16:43')]), undefined)
})

test('a commit that was built again counts with its last build', () => {
  assert.equal(buildSeconds([at(done, '09:02:00'), at(running, '09:00:00'), at(done, '02:18:04'), at(running, '02:16:43')]), 120)
  assert.equal(buildSeconds([at({ state: 'failure', description: 'Deployment has failed' }, '09:02:00'), at(running, '09:00:00'), at(done, '02:18:04'), at(running, '02:16:43')]), 81)
})

test('of two projects the slower one counts', () => {
  assert.equal(buildSeconds([at(done, '02:18:00', 'a'), at(running, '02:17:00', 'a'), at(done, '02:20:00', 'b'), at(running, '02:17:00', 'b')]), 180)
})

test('seconds are written as on a clock', () => {
  assert.equal(clockTime(0), '0:00')
  assert.equal(clockTime(175.9), '2:55')
  assert.equal(clockTime(3600), '60:00')
  assert.equal(clockTime(-3), '0:00')
})

test('a failure says why, in the words of the host', () => {
  assert.equal(failureReason([{ state: 'success', description: 'Deployment has completed' }, { state: 'failure', description: ' No access ' }]), 'No access')
  assert.equal(failureReason([{ state: 'error', description: 'Canceled by a newer one' }, { state: 'failure', description: 'No access' }]), 'No access')
  assert.equal(failureReason([{ state: 'error', description: null }]), undefined)
  assert.equal(failureReason([{ state: 'success', description: 'Deployment has completed' }]), undefined)
})
