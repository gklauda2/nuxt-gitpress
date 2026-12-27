// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withoutPrivateParts } from '../layers/core/modules/public-content.ts'
import { isFilePath } from '../layers/core/shared/utils/filePath.ts'

test('a draft keeps what places it and loses what it says', () => {
  const draft = { draft: true, postId: 7, date: '2026-01-01', stem: 'posts/2026-01-01-a', title: 'Secret', description: 'Secret', rawbody: 'Secret', body: { type: 'minimark', value: [['p', {}, 'Secret']], toc: { links: [{ text: 'Secret' }] } }, categories: ['a'], tags: ['b'], image: '/uploads/secret.avif' }
  withoutPrivateParts(draft)
  assert.equal(JSON.stringify(draft).includes('ecret'), false)
  assert.equal(draft.draft, true)
  assert.equal(draft.postId, 7)
  assert.equal(draft.stem, 'posts/2026-01-01-a')
})

test('a published post loses its raw text only', () => {
  const post = { draft: false, title: 'A post', rawbody: 'Text', body: { type: 'minimark', value: [['p', {}, 'Text']] } }
  withoutPrivateParts(post)
  assert.equal(post.title, 'A post')
  assert.equal(post.rawbody, '')
  assert.equal(post.body.value.length, 1)
})

test('an address with an ending names a file', () => {
  assert.equal(isFilePath('/uploads/2026/01/a.pdf'), true)
  assert.equal(isFilePath('/feed.xml?x=1'), true)
  assert.equal(isFilePath('/about/'), false)
  assert.equal(isFilePath('/2026.01/'), false)
  assert.equal(isFilePath('https://example.org/a.pdf'), false)
})
