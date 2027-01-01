// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createJiti } from 'jiti'

const alias = { '#build/permalinks.mjs': fileURLToPath(new URL('../layers/core/shared/utils/permalinks.ts', import.meta.url)) }
const { isSameList, pageNumbers } = await createJiti(import.meta.url, { alias }).import('../layers/core/shared/utils/postRoute.ts')

test('the pages of one list are told from other addresses', () => {
  assert.equal(isSameList('/page/2/', '/'), true)
  assert.equal(isSameList('/', '/page/3'), true)
  assert.equal(isSameList('/en/category/news/page/2/', '/en/category/news/page/3/'), true)
  // The same page, another list, another language, a post.
  assert.equal(isSameList('/page/2/', '/page/2'), false)
  assert.equal(isSameList('/category/news/', '/category/other/page/2/'), false)
  assert.equal(isSameList('/en/', '/page/2/'), false)
  assert.equal(isSameList('/101/a-post/', '/'), false)
})

test('the numbers below a list name its ends and the neighbours of the page', () => {
  assert.deepEqual(pageNumbers(1, 12), [1, 2, 3, 4, 0, 12])
  assert.deepEqual(pageNumbers(6, 12), [1, 0, 5, 6, 7, 0, 12])
  assert.deepEqual(pageNumbers(12, 12), [1, 0, 9, 10, 11, 12])
  // A gap of one page is that page.
  assert.deepEqual(pageNumbers(4, 12), [1, 2, 3, 4, 5, 0, 12])
  for (let count = 2; count <= 6; count++) {
    for (let page = 1; page <= count; page++) assert.deepEqual(pageNumbers(page, count), Array.from({ length: count }, (_, at) => at + 1))
  }
})
