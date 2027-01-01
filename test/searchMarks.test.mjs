// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { markedExcerpt, markedTitle, plainExcerpt } from '../layers/core/shared/utils/searchMarks.ts'

test('an excerpt keeps its marks and nothing else of HTML', () => {
  const html = 'A &lt;b&gt; &amp; <mark>photos.</mark> <img src=x onerror=alert(1)>'
  assert.equal(plainExcerpt(html), 'A <b> & photos. <img src=x onerror=alert(1)>')
  assert.equal(markedExcerpt(html, 'photo'), 'A &lt;b&gt; &amp; <mark>photo</mark>s. &lt;img src=x onerror=alert(1)&gt;')
})

test('a word found by its stem is marked as a whole', () => {
  assert.equal(markedExcerpt('<mark>announcement.</mark>', 'announcements'), '<mark>announcement.</mark>')
})

test('in a title the words are marked as far as they were typed', () => {
  assert.equal(markedTitle('Report with photos', 'photo rep'), '<mark>Rep</mark>ort with <mark>photo</mark>s')
  assert.equal(markedTitle('Über <Blogs>', 'uber'), '<mark>Über</mark> &lt;Blogs&gt;')
  assert.equal(markedTitle('Ένα άρθρο', 'αρθ'), 'Ένα <mark>άρθ</mark>ρο')
  assert.equal(markedTitle('A title', ' - '), 'A title')
})
