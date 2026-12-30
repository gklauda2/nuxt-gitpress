// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { XMLParser, XMLValidator } from 'fast-xml-parser'
import { createJiti } from 'jiti'

const { feedHtml, feedXml } = await createJiti(import.meta.url).import('../layers/core/shared/utils/feed.ts')

const BASE = 'https://example.org'
const PAGE = 'https://example.org/12/a-post/'
const html = nodes => feedHtml(nodes, BASE, PAGE)

test('addresses in a feed are full ones', () => {
  assert.equal(html([['p', {}, ['a', { href: '/about' }, 'A'], ['a', { href: '#note' }, 'B'], ['a', { href: 'https://other.org/x' }, 'C']]]),
    '<p><a href="https://example.org/about/">A</a><a href="https://example.org/12/a-post/#note">B</a><a href="https://other.org/x">C</a></p>')
  assert.equal(html([['img', { src: '/uploads/a b.avif', alt: 'A "b"', srcset: 'x', class: 'y', width: 4 }]]),
    '<img src="https://example.org/uploads/a%20b.avif" alt="A &quot;b&quot;" width="4">')
})

test('nothing that runs gets into a feed', () => {
  assert.equal(html([['script', {}, 'alert(1)'], ['style', {}, 'p{}'], ['a', { href: 'javascript:alert(1)', onclick: 'x' }, 'A'], 'a < b']), '<a>A</a>a &lt; b')
})

test('a recording stays playable, a player of another site becomes a link', () => {
  assert.match(html([['img', { src: '/uploads/talk.mp3', alt: 'Talk' }]]), /^<audio controls src="https:\/\/example\.org\/uploads\/talk\.mp3"><\/audio> <a [^>]+>Talk<\/a>$/)
  assert.equal(html([['iframe', { src: 'https://player.example/1' }]]), '<p><a href="https://player.example/1">https://player.example/1</a></p>')
})

test('elements a reader does not know leave their text', () => {
  assert.equal(html([['prose-note', { icon: 'x' }, ['p', {}, 'Text']], ['pre', { class: 'shiki' }, ['code', {}, ['span', { style: 'color:red' }, 'let a']]]]), '<p>Text</p><pre><code>let a</code></pre>')
  assert.equal(html(undefined), '')
})

test('the feed is valid XML and says what it should', () => {
  const xml = feedXml({
    title: 'Cats & dogs', url: `${BASE}/`, feedUrl: `${BASE}/feed.xml`, language: 'de',
    items: [
      { title: 'A <b> \u0007 post', url: PAGE, date: '2026-05-06', html: '<p>Text ]]> &amp; more 🐈</p>', terms: ['News'], description: 'Short' },
      { title: 'No date', url: `${BASE}/2/`, date: 'soon', html: '', terms: [] }
    ]
  })
  assert.equal(XMLValidator.validate(xml), true)
  const { channel } = new XMLParser({ ignoreAttributes: false }).parse(xml).rss
  assert.equal(channel.title, 'Cats & dogs')
  assert.equal(channel.description, 'Cats & dogs')
  assert.equal(channel['atom:link']['@_href'], 'https://example.org/feed.xml')
  assert.equal(channel.item[0].title, 'A <b>  post')
  assert.equal(channel.item[0].pubDate, 'Wed, 06 May 2026 00:00:00 GMT')
  assert.equal(channel.item[0]['content:encoded'], '<p>Text ]]> &amp; more 🐈</p>')
  assert.equal('pubDate' in channel.item[1], false)
})

test('a number as a tag, and a film with its files inside', () => {
  const xml = feedXml({ title: 1984, url: 'https://a.org/', feedUrl: 'https://a.org/feed.xml', language: 'en', items: [{ title: 'A', url: 'https://a.org/1/', date: '2026-01-01', html: '', terms: [2024] }] })
  assert.match(xml, /<category>2024<\/category>/)
  assert.equal(feedHtml([['video', {}, ['source', { src: '/uploads/a.mp4', type: 'video/mp4' }]]], 'https://a.org', 'https://a.org/1/'),
    '<video controls><source src="https://a.org/uploads/a.mp4" type="video/mp4"></video>')
})

test('a caption stays below its image in a feed', () => {
  const figure = ['span', { class: 'image-figure', role: 'figure' }, ['img', { src: '/a.avif', alt: 'A' }], ['span', { class: 'image-caption' }, 'Photo: Ann & Co']]
  assert.equal(feedHtml([figure], 'https://example.org', 'https://example.org/1/'), '<img src="https://example.org/a.avif" alt="A"><br><small>Photo: Ann &amp; Co</small>')
})
