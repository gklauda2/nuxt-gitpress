// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareTexts, compareWords } from '../layers/editor/shared/utils/textDiff.ts'
import { changedFields, nextPath, previousPath, restoredPage, restoredPost } from '../layers/editor/shared/utils/versions.ts'

const side = (blocks, kind) => blocks.flatMap(block => block.parts).filter(part => part.kind === 'same' || part.kind === kind).map(part => part.text).join('')
const marked = parts => parts.filter(part => part.kind !== 'same').map(part => `${part.kind === 'added' ? '+' : '-'}${part.text}`)

test('both versions can be read from the comparison, whatever changed', () => {
  const pairs = [
    ['One.\n\nTwo is here.\n\nThree.\n', 'One.\n\nTwo was there.\n\nThree.\n\nFour.\n'],
    ['', 'All new.\n'],
    ['All gone.\n', ''],
    ['日本のニュースです。\n', '日本の新しいニュースです。\n'],
    ['Same.\n', 'Same.\n'],
    ['a b c d e f\n', 'a x c y e f\n']
  ]
  for (const [before, after] of pairs) {
    const blocks = compareTexts(before, after)
    assert.equal(side(blocks, 'removed'), before)
    assert.equal(side(blocks, 'added'), after)
  }
})

test('an unchanged text has no changed passage, whatever its line ends', () => {
  assert.equal(compareTexts('One.\r\n\r\nTwo.', 'One.\n\nTwo.\n').some(block => block.changed), false)
})

test('single words are marked, neighbours as one change', () => {
  assert.deepEqual(marked(compareWords('The quick brown fox jumps over the dog', 'The slow red fox jumps over the dog')), ['-quick brown', '+slow red'])
})

test('words are told apart in scripts without spaces and without Latin letters', () => {
  assert.deepEqual(marked(compareWords('Новости города сегодня вечером', 'Новости страны сегодня вечером')), ['-города', '+страны'])
  assert.deepEqual(marked(compareWords('أخبار المدينة اليوم في المساء', 'أخبار البلاد اليوم في المساء')), ['-المدينة', '+البلاد'])
})

test('a passage written anew is shown as a whole', () => {
  assert.deepEqual(compareWords('Rain falls on the harbour all night.', 'Nobody expected such a price.').map(part => part.kind), ['removed', 'added'])
})

test('a long text is compared in reasonable time', () => {
  const line = index => Array.from({ length: 40 }, (_, word) => `w${(index * 7 + word * 13) % 997}`).join(' ')
  const before = Array.from({ length: 1500 }, (_, index) => line(index)).join('\n')
  const after = Array.from({ length: 1500 }, (_, index) => line(index + 3000).replace('w1', 'x1')).join('\n')
  const start = Date.now()
  compareTexts(before, after)
  assert.ok(Date.now() - start < 5000)
})

test('a renamed file is followed to its old name', () => {
  const to = 'content/posts/2026-01-02-new.md'
  const from = 'content/posts/2026-01-01-old.md'
  assert.equal(previousPath([{ filename: to, status: 'renamed', previous_filename: from }], to), from)
  // Too much changed for GitHub to see the rename.
  assert.equal(previousPath([{ filename: to, status: 'added' }, { filename: from, status: 'removed' }, { filename: 'content/de/posts/x.md', status: 'removed' }], to), from)
})

test('a file that is simply new has no old name', () => {
  const path = 'content/posts/2026-01-02-new.md'
  assert.equal(previousPath([{ filename: path, status: 'added' }], path), undefined)
  assert.equal(previousPath([{ filename: path, status: 'added' }, { filename: 'content/pages/a.md', status: 'removed' }], path), undefined)
  assert.equal(previousPath([{ filename: path, status: 'added' }, { filename: 'content/posts/a.md', status: 'removed' }, { filename: 'content/posts/b.md', status: 'removed' }], path), undefined)
  assert.equal(previousPath([{ filename: path, status: 'modified' }, { filename: 'content/posts/a.md', status: 'removed' }], path), undefined)
  assert.equal(previousPath([{ filename: path, status: 'renamed', previous_filename: 'drafts/a.md' }], path), undefined)
})

const post = { postId: 7, slug: 'now', addressSlug: 'jetzt', title: 'Now', description: 'N', date: '2026-02-02', image: '/n.avif', categories: ['A'], tags: [], featured: true, featuredImage: '', pinned: true, isDraft: false, markdown: 'Now.' }

test('restoring a post brings back its text and details, not its place, address or state', () => {
  const old = { ...post, postId: 3, slug: 'then', addressSlug: '', title: 'Then', date: '2025-01-01', categories: ['B', 'C'], featured: false, pinned: false, isDraft: true, markdown: 'Then.' }
  assert.deepEqual(restoredPost(post, old), { ...post, title: 'Then', categories: ['B', 'C'], markdown: 'Then.' })
  assert.notEqual(restoredPost(post, old).categories, old.categories)
})

test('restoring a page keeps its address and state', () => {
  const page = { slug: 'about', addressSlug: '', title: 'About', description: '', isDraft: false, markdown: 'Now.' }
  assert.deepEqual(restoredPage(page, { ...page, slug: 'old', title: 'Old', isDraft: true, markdown: 'Then.' }), { ...page, title: 'Old', markdown: 'Then.' })
})

test('changed details are named, the text is not among them', () => {
  assert.deepEqual(changedFields({ ...post, title: 'Then', tags: ['x'], pinned: false, markdown: 'Then.' }, post), [
    { field: 'title', before: 'Then', after: 'Now' },
    { field: 'tags', before: 'x', after: '' },
    { field: 'pinned', before: '', after: '✓' }
  ])
  assert.ok(changedFields(null, post).every(change => change.before === ''))
})

test('a file that is gone is found under its new name', () => {
  const [old, now] = ['content/posts/a.md', 'content/posts/b.md']
  assert.equal(nextPath([{ filename: now, status: 'renamed', previous_filename: old }], old), now)
  assert.equal(nextPath([{ filename: old, status: 'removed' }, { filename: now, status: 'added' }, { filename: 'content/de/posts/b.md', status: 'added' }], old), now)
  // Deleted, which is something else than not knowing.
  assert.equal(nextPath([{ filename: old, status: 'removed' }], old), null)
  // Two that came: which one it is cannot be told.
  assert.equal(nextPath([{ filename: old, status: 'removed' }, { filename: now, status: 'added' }, { filename: 'content/posts/c.md', status: 'added' }], old), undefined)
  assert.equal(nextPath([{ filename: old, status: 'modified' }, { filename: now, status: 'added' }], old), undefined)
})
