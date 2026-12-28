import assert from 'node:assert/strict'
import { test } from 'node:test'
import { neighboursOf } from '../layers/editor/app/utils/neighbours.ts'

const items = ['a', 'b', 'c'].map(path => ({ path }))

test('an image has those next to it as neighbours', () => {
  assert.deepEqual(neighboursOf(items, 'b'), { previous: items[0], next: items[2] })
})

test('at the ends it does not go round', () => {
  assert.equal(neighboursOf(items, 'a').previous, undefined)
  assert.equal(neighboursOf(items, 'c').next, undefined)
})

test('an image that is not on show has none', () => {
  assert.deepEqual(neighboursOf(items, 'x'), {})
  assert.deepEqual(neighboursOf(items, undefined), {})
})
