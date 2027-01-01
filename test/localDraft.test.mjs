// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { localDraftKey, localDraftKeys, readLocalDraft, removeLocalDraft, windowDraftKey, writeLocalDraft } from '../layers/editor/shared/utils/localDraft.ts'
import { shareLocale } from '../layers/core/shared/utils/shareLocale.ts'

function memory() {
  const items = new Map()
  return { getItem: key => items.get(key) ?? null, setItem: (key, value) => { items.set(key, value) }, removeItem: (key) => { items.delete(key) }, items }
}

test('a copy is read back as it was written', () => {
  const storage = memory()
  const key = localDraftKey('post', 'de', '2026-06-15-a-first-post')
  assert.equal(writeLocalDraft(storage, key, { title: 'A', body: 'text' }, 1000), true)
  assert.deepEqual(readLocalDraft(storage, key), { savedAt: 1000, base: '', draft: { title: 'A', body: 'text' } })
  removeLocalDraft(storage, key)
  assert.equal(readLocalDraft(storage, key), undefined)
})

test('a copy knows the version it is based on', () => {
  const storage = memory()
  writeLocalDraft(storage, 'k', { title: 'A' }, 1, 'abc123')
  assert.equal(readLocalDraft(storage, 'k').base, 'abc123')
  // A copy written before the version was kept counts as based on none.
  storage.setItem('old', JSON.stringify({ savedAt: 1, draft: { title: 'A' } }))
  assert.equal(readLocalDraft(storage, 'old').base, '')
})

test('posts, pages and languages do not share a copy', () => {
  const keys = new Set([localDraftKey('post', 'en', 'about'), localDraftKey('page', 'en', 'about'), localDraftKey('page', 'de', 'about')])
  assert.equal(keys.size, 3)
})

test('what cannot be read counts as no copy', () => {
  const storage = memory()
  storage.setItem('a', '{broken')
  storage.setItem('b', JSON.stringify({ draft: { title: 'A' } }))
  storage.setItem('c', JSON.stringify({ savedAt: 5, draft: null }))
  for (const key of ['a', 'b', 'c', 'missing']) assert.equal(readLocalDraft(storage, key), undefined)
})

test('a full storage does not throw', () => {
  const full = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError') }, removeItem: () => { throw new Error('blocked') } }
  assert.equal(writeLocalDraft(full, 'k', { title: 'A' }, 1), false)
  assert.doesNotThrow(() => removeLocalDraft(full, 'k'))
})

test('the language of a shared link carries a country', () => {
  assert.equal(shareLocale('de'), 'de_DE')
  assert.equal(shareLocale('pt-PT'), 'pt_PT')
  assert.equal(shareLocale('tr'), 'tr_TR')
  assert.equal(shareLocale('xx'), undefined)
  assert.equal(shareLocale(undefined), undefined)
})

test('copies of single windows are found beside the usual one', () => {
  const storage = memory()
  storage.key = at => [...storage.items.keys()][at] ?? null
  Object.defineProperty(storage, 'length', { get: () => storage.items.size })
  const key = localDraftKey('post', 'en', 'a-post')
  writeLocalDraft(storage, windowDraftKey(key, 'w1'), { title: 'A' }, 1)
  writeLocalDraft(storage, localDraftKey('post', 'en', 'a-post-2'), { title: 'B' }, 1)
  assert.deepEqual(localDraftKeys(storage, key), [key, windowDraftKey(key, 'w1')])
})
