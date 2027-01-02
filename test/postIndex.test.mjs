// node --test test/
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createJiti } from 'jiti'

const jiti = createJiti(import.meta.url)
const { gitChecksum, postIndexOf } = await jiti.import('../layers/editor/modules/post-index.ts')

// Expected values: `git hash-object`. If they differ, the administration reads
// every post from GitHub again.
test('the checksum of a post is the one Git has for the file', () => {
  assert.equal(gitChecksum(Buffer.from('')), 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391')
  assert.equal(gitChecksum(Buffer.from('hello\n')), 'ce013625030ba8dba906f756967f9e9ca394464a')
  assert.equal(gitChecksum(Buffer.from('Grüße\n')), '05bb5b40eaf6cd35f14fb829a0a85d61c8875418')
})

test('the index holds the posts of every language, and nothing of their text', () => {
  const dir = mkdtempSync(join(tmpdir(), 'plainpress-index-'))
  try {
    for (const folder of ['posts', 'fr/posts', 'pages']) mkdirSync(join(dir, folder), { recursive: true })
    const post = '---\npostId: 7\ntitle: "One"\ncategories: [News]\ntags: [One, Two]\npinned: true\n---\n\nSecret text\n'
    writeFileSync(join(dir, 'posts/2026-01-02-one.md'), post)
    writeFileSync(join(dir, 'fr/posts/2026-01-02-one.md'), post.replace('One', 'Un'))
    writeFileSync(join(dir, 'pages/about.md'), post)
    const index = postIndexOf(dir)
    assert.deepEqual(Object.values(index).map(entry => entry.title).sort(), ['One', 'Un'])
    assert.deepEqual(index[`2026-01-02-one:${gitChecksum(Buffer.from(post))}`], { postId: 7, title: 'One', date: '2026-01-02', categories: ['News'], tags: ['One', 'Two'], pinned: true, featured: false, isDraft: false })
    assert.equal(JSON.stringify(index).includes('Secret'), false)
  }
  finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
