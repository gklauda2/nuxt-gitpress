// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createJiti } from 'jiti'

const alias = { '#build/permalinks.mjs': fileURLToPath(new URL('../layers/core/shared/utils/permalinks.ts', import.meta.url)) }
const { isSameList } = await createJiti(import.meta.url, { alias }).import('../layers/core/shared/utils/postRoute.ts')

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
