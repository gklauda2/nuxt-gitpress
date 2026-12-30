// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createJiti } from 'jiti'

// The addresses of a site come from its build; nothing here needs them.
const alias = { '#build/permalinks.mjs': fileURLToPath(new URL('../layers/core/shared/utils/permalinks.ts', import.meta.url)) }
const { categoryOptions, isNewTerm, matchingTerms, tagOptions } = await createJiti(import.meta.url, { alias }).import('../layers/editor/shared/utils/termOptions.ts')
const { formatPostDate } = await createJiti(import.meta.url, { alias }).import('../layers/core/shared/utils/postRoute.ts')
const names = options => options.map(option => option.name)

test('categories come as the tree has them, those only posts name last', () => {
  const options = categoryOptions([{ name: 'News' }, { name: 'Berlin', parent: 'News' }], [{ categories: ['Extra', 'news'] }])
  assert.deepEqual(options, [{ name: 'News', depth: 0, parent: undefined }, { name: 'Berlin', depth: 1, parent: 'News' }, { name: 'Extra', depth: 0, parent: undefined }])
})

test('the most used tags come first, and every tag once', () => {
  assert.deepEqual(names(tagOptions([{ tags: ['Rare', 'Often'] }, { tags: ['often', 'Often'] }, { tags: ['Also rare'] }])), ['Often', 'Also rare', 'Rare'])
})

test('typing narrows the choice, whatever the case and the accents', () => {
  const options = ['Subkultur', 'Café', 'Kultur', 'Politik'].map(name => ({ name, depth: 0 }))
  assert.deepEqual(names(matchingTerms(options, 'kult')), ['Kultur', 'Subkultur'])
  assert.deepEqual(names(matchingTerms([{ name: 'Kulturpolitik', depth: 0 }, ...options], 'kultur', 2)), ['Kultur', 'Kulturpolitik'])
  assert.deepEqual(names(matchingTerms(options, 'CAFE')), ['Café'])
  assert.deepEqual(names(matchingTerms(options, ' ')), names(options))
  assert.deepEqual(names(matchingTerms(options, '', 2)), ['Subkultur', 'Café'])
  assert.deepEqual(matchingTerms(options, 'nothing'), [])
})

test('only a term that is not there yet can be added', () => {
  const options = [{ name: 'Subkultur', depth: 0 }]
  assert.equal(isNewTerm(options, [], 'Kultur'), true)
  assert.equal(isNewTerm(options, [], 'subkultur '), false)
  assert.equal(isNewTerm(options, ['Kultur'], 'kultur'), false)
  assert.equal(isNewTerm(options, [], ' ?! '), false)
})

test('a date is written out only where every browser can', () => {
  assert.equal(formatPostDate('2026-12-09', 'de-DE'), '9. Dezember 2026')
  assert.equal(formatPostDate('2026-12-09', 'cy'), '2026-12-09')
})
