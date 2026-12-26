// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { worthIt } from '../layers/core/app/utils/imageViewer.ts'

test('a large file behind a small image is worth opening', () => {
  assert.equal(worthIt(2480, 180, 1280), true)
  assert.equal(worthIt(1500, 600, 1600), true)
})

test('a thumbnail without a larger original is not', () => {
  assert.equal(worthIt(150, 150, 1280), false)
  assert.equal(worthIt(300, 280, 1280), false)
})

test('the layer cannot show more than the window is wide', () => {
  assert.equal(worthIt(2480, 360, 390), false)
  assert.equal(worthIt(2480, 180, 390), true)
})
