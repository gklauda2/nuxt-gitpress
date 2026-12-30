import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { createJiti } from 'jiti'

const jiti = createJiti(import.meta.url)
const { forwardingPage, hasShortAddresses } = await jiti.import('../layers/core/shared/utils/shortAddress.ts')
const { writeShortAddresses } = await jiti.import('../layers/core/modules/short-addresses.ts')

test('only a pattern that begins with the number has short addresses', () => {
  assert.equal(hasShortAddresses('/%post_id%/%postname%/'), true)
  for (const pattern of ['/%post_id%/', '/%post_id%/%year%/%postname%/', '/%year%/%postname%/', '/%postname%/%post_id%/', '/archive/%post_id%/%postname%/']) assert.equal(hasShortAddresses(pattern), false, pattern)
})

test('the number of a post leads to its address, and nothing is written over', () => {
  const dir = mkdtempSync(join(tmpdir(), 'short-'))
  try {
    const page = (path, text = 'page') => {
      mkdirSync(dirname(join(dir, path)), { recursive: true })
      writeFileSync(join(dir, path), text)
    }
    page('12/my-post/index.html')
    page('en/13/other/index.html')
    page('fr/14/not-a-language-of-the-blog/index.html')
    page('15/index.html', 'own')
    page('15/post/index.html')
    page('16/new-name/index.html')
    page('16/new-name.md')
    page('16/old-name/index.html')
    page('about/index.html')
    assert.equal(writeShortAddresses(dir, ['', 'en']), 3)
    assert.match(readFileSync(join(dir, '12/index.html'), 'utf8'), /url=\/12\/my-post\/"/)
    assert.match(readFileSync(join(dir, 'en/13/index.html'), 'utf8'), /url=\/en\/13\/other\/"/)
    assert.match(readFileSync(join(dir, '16/index.html'), 'utf8'), /url=\/16\/new-name\/"/)
    assert.equal(readFileSync(join(dir, '15/index.html'), 'utf8'), 'own')
    assert.equal(existsSync(join(dir, 'fr/14/index.html')), false)
  } finally {
    rmSync(dir, { recursive: true })
  }
})

test('an address cannot break out of the page', () => {
  assert.doesNotMatch(forwardingPage('/1/"><script>/'), /<script>/)
})
