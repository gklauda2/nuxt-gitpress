// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isInternalPath } from '../layers/editor/shared/utils/internalPath.ts'

test('a screen of the editor is an internal path', () => {
  assert.equal(isInternalPath('/'), true)
  assert.equal(isInternalPath('/post/2026-01-01-a-post?language=de'), true)
})

test('an address of another site is not', () => {
  assert.equal(isInternalPath('//example.org'), false)
  assert.equal(isInternalPath('/\\example.org'), false)
  assert.equal(isInternalPath('https://example.org'), false)
  assert.equal(isInternalPath(''), false)
})

test('nor is one a browser would turn into one', () => {
  // Browsers drop tabs and line breaks from an address.
  assert.equal(isInternalPath('/\t/example.org'), false)
  assert.equal(isInternalPath('/\n/example.org'), false)
  assert.equal(isInternalPath('/a\\b'), false)
})
