// node --test test/
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, test } from 'node:test'
import { createJiti } from 'jiti'

const { publicText, writeMarkdownPages } = await createJiti(import.meta.url).import('../layers/core/modules/markdown-pages.ts')

const root = mkdtempSync(join(tmpdir(), 'plainpress-markdown-'))
after(() => rmSync(root, { recursive: true, force: true }))

function write(path, text) {
  const file = join(root, path)
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text)
}
const read = path => readFileSync(join(root, 'out', path), 'utf8')
const page = path => write(`out${path}index.html`, 'page')

write('content/settings.yml', 'title: A blog\ntagline: About\nurl: https://example.org\nlanguages: [en, de]\ntranslations:\n  de:\n    title: Ein Blog\n')
write('content/pages/about.md', '---\ntitle: About\n---\n\nWe.\n')
write('content/posts/2026-05-06-first.md', '---\npostId: 1\ntitle: "First: a [post]"\ndescription: Short\ndate: "2026-05-06"\nauthor: Somebody\ncategories: [News]\n---\n\nBefore.\n\n<!--more-->\n\nAfter, `<!--more-->` stays.\n')
write('content/posts/2026-05-07-second.md', '---\npostId: 2\ntitle: Second\ndate: 2026-05-07\n---\nText\n')
write('content/posts/2026-05-08-secret.md', '---\npostId: 3\ntitle: Secret\ndraft: true\ndate: "2026-05-08"\n---\nText\n')
write('content/de/posts/2026-05-06-first.md', '---\npostId: 1\ntitle: Erster\nslug: erster\ndate: "2026-05-06"\n---\nText\n')
for (const path of ['/', '/about/', '/1/first/', '/2/second/', '/de/', '/de/1/erster/']) page(path)

const count = writeMarkdownPages(root, join(root, 'out'))

test('every page and post has its text as Markdown', () => {
  assert.equal(count, 6)
  assert.equal(read('1/first.md'), `---
title: "First: a [post]"
description: Short
date: 2026-05-06
url: https://example.org/1/first/
language: en
categories:
  - News
---

# First: a [post]

Before.


After, \`<!--more-->\` stays.
`)
  assert.match(read('de/1/erster.md'), /^url: https:\/\/example\.org\/de\/1\/erster\/$/m)
})

test('a draft has none', () => {
  assert.equal(existsSync(join(root, 'out/3/secret.md')), false)
  assert.doesNotMatch(read('index.md'), /Secret/)
})

test('the home page lists everything, newest first', () => {
  const home = read('index.md')
  assert.match(home, /- \[About\]\(\/about\.md\)/)
  assert.match(home, /- 2026-05-07: \[Second\]\(\/2\/second\.md\)\n- 2026-05-06: \[First: a \\\[post\\\]\]\(\/1\/first\.md\) – Short/)
  assert.match(home, /- \[Deutsch\]\(\/de\.md\)/)
  assert.match(read('de.md'), /^# Ein Blog$/m)
  assert.match(read('de.md'), /- \[English\]\(\/index\.md\)/)
})

test('a file the blog brings itself is not replaced', () => {
  write('out/about.md', 'own')
  writeMarkdownPages(root, join(root, 'out'))
  assert.equal(read('about.md'), 'own')
})

test('comments of the authors are left out, in code they are text', () => {
  const { text } = publicText([
    'A <!-- secret --> b.', '', '<!--', 'secret', '', 'secret', '-->', '', '::note', '<!-- secret -->', 'Hint', '::', '',
    '- it`s', '- <!-- secret --> it`s', '', '```html', '<!--more-->', '```', '', 'Write `<!-- more -->`.', '', '<!-- secret, never closed', '', 'secret'
  ].join('\n'))
  assert.doesNotMatch(text, /secret/)
  assert.match(text, /```html\n<!--more-->\n```/)
  assert.match(text, /Write `<!-- more -->`\./)
  assert.match(text, /^A {2}b\.$/m)
  assert.match(text, /Hint/)
})

test('what is no comment stays', () => {
  for (const body of ['a <!-- b, never closed\n\nc', 'x\r\n\r\ny\r\n', '# T\n\nText\n']) assert.equal(publicText(body).text, body)
})

test('files with a slip in their head or in the settings are read as the pages read them', () => {
  const site = mkdtempSync(join(tmpdir(), 'plainpress-markdown-'))
  const put = (path, text) => { mkdirSync(dirname(join(site, path)), { recursive: true }); writeFileSync(join(site, path), text) }
  put('content/settings.yml', 'title: One\ntitle: Two\n')
  put('content/pages/about.md', '# About us\n\nWe.\n')
  put('content/pages/index.md', '---\ntitle: Odd\n---\n\nOdd.\n')
  put('content/posts/2026-01-01-a.md', '---\npostId: 1\ntitle: A\ntitle: B\ndate: "2026-01-01"\n---\nText\n')
  put('content/posts/2026-01-02-d.md', '---\npostId: 2\ntitle: D\ndraft: "yes"\ndate: "2026-01-02"\n---\nText\n')
  for (const path of ['', 'about/', 'index/', '1/a/', '2/d/']) put(`out/${path}index.html`, 'page')
  writeMarkdownPages(site, join(site, 'out'))
  const out = path => readFileSync(join(site, 'out', path), 'utf8')
  assert.match(out('index.md'), /^# Two$/m)
  assert.match(out('index.md'), /\[About us\]\(\/about\.md\)/)
  assert.match(out('about.md'), /---\n\n# About us\n\nWe\.\n$/)
  assert.match(out('1/a.md'), /^title: B$/m)
  assert.equal(existsSync(join(site, 'out/2/d.md')), false)
  rmSync(site, { recursive: true, force: true })
})

test('a comment is found where only the parser of the site sees that it is one', () => {
  const texts = [
    '| Ort | Zeit |\n|---|---|\n| Geht`s los? | <!-- secret --> Um 8`e |\n',
    ':badge{label="it`s"} <!-- secret --> it`s\n',
    '::code-box\n---\ncode: |\n  ```\n---\nHint\n::\n\n<!-- secret -->\n\nText\n',
    '[//]: # (secret)\n\nText\n'
  ]
  for (const body of texts.flatMap(text => [text, text.replace(/\n/g, '\r\n')])) assert.doesNotMatch(publicText(body).text, /secret/)
})

test('a comment nobody closed takes nothing with it that the site shows', () => {
  assert.equal(publicText('- one\n- <!-- TODO\n\ntwo\n\n<!--more-->\n\nthree\n').text, '- one\n- \n\ntwo\n\n\nthree\n')
  assert.equal(publicText('An arrow <!--> one\n\n<!--more-->\n\ntwo\n').text, 'An arrow  one\n\n\ntwo\n')
  assert.match(publicText('::note\n<!-- TODO\n::\n\none\n\n<!--more-->\n\ntwo\n').text, /one\n\n\ntwo/)
})

test('a text without a title in its head begins with it', () => {
  assert.deepEqual(publicText('<!-- note -->\n\n# Hello *World* [link](/x)\n\nText\n'), { text: '\n# Hello *World* [link](/x)\n\nText\n', heading: 'Hello World link', rest: '\n\nText\n' })
  assert.equal(publicText('Long\ntitle\n===\n\nText').rest.trim(), 'Text')
})
