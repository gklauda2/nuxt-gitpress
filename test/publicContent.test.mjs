// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isOfOtherLanguage, withMoreAnchor, withoutPrivateParts } from '../layers/core/modules/public-content.ts'
import { isFilePath } from '../layers/core/shared/utils/filePath.ts'

test('a draft keeps what places it and loses what it says', () => {
  const draft = { draft: true, postId: 7, date: '2026-01-01', stem: 'posts/2026-01-01-a', title: 'Secret', description: 'Secret', rawbody: 'Secret', body: { type: 'minimark', value: [['p', {}, 'Secret']], toc: { links: [{ text: 'Secret' }] } }, categories: ['a'], tags: ['b'], image: '/uploads/secret.avif', imageThumb: '/uploads/secret.480.avif', imageSrcset: '/uploads/secret.480.avif 480w' }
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

test('a post with an excerpt gets a mark where the excerpt ends', () => {
  const post = { postId: 12, excerpt: { type: 'minimark', value: [['p', {}, 'One']] }, body: { type: 'minimark', value: [['p', {}, 'One'], ['p', {}, 'Two']] } }
  withMoreAnchor(post)
  assert.equal(post.body.value.length, 3)
  assert.equal(post.body.value[1][0], 'span')
  assert.equal(post.body.value[1][1].id, 'more-12')
  assert.equal(post.excerpt.value.length, 1)
})

test('without an excerpt, or with nothing after it, there is no mark', () => {
  const plain = { postId: 1, body: { type: 'minimark', value: [['p', {}, 'One']] } }
  withMoreAnchor(plain)
  assert.equal(plain.body.value.length, 1)
  const whole = { postId: 2, excerpt: { type: 'minimark', value: [['p', {}, 'One']] }, body: { type: 'minimark', value: [['p', {}, 'One']] } }
  withMoreAnchor(whole)
  assert.equal(whole.body.value.length, 1)
  const draft = { postId: 3, draft: true, excerpt: undefined, body: { type: 'minimark', value: [] } }
  withMoreAnchor(draft)
  assert.equal(draft.body.value.length, 0)
})

test('an address with an ending names a file', () => {
  assert.equal(isFilePath('/uploads/2026/01/a.pdf'), true)
  assert.equal(isFilePath('/feed.xml?x=1'), true)
  assert.equal(isFilePath('/about/'), false)
  assert.equal(isFilePath('/2026.01/'), false)
  assert.equal(isFilePath('https://example.org/a.pdf'), false)
})

test('a text in a language that was taken out is not public', () => {
  assert.equal(isOfOtherLanguage('en/posts/2026-01-01-a', []), true)
  assert.equal(isOfOtherLanguage('en/pages/about', ['de', 'fr']), true)
  assert.equal(isOfOtherLanguage('en/pages/about', ['de', 'en']), false)
  assert.equal(isOfOtherLanguage('zh-hant/sidebar/01-search', ['de', 'zh-hant']), false)
  assert.equal(isOfOtherLanguage('posts/2026-01-01-a', []), false)
})
