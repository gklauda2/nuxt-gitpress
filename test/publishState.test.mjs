import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildAddress, publishState } from '../layers/editor/shared/utils/publishState.ts'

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
