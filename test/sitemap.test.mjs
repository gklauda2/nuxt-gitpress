// node --test test/
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { XMLParser, XMLValidator } from 'fast-xml-parser'
import { createJiti } from 'jiti'

const { writeSitemap } = await createJiti(import.meta.url).import('../layers/core/modules/sitemap.ts')

/** Builds a site out of `files` (name → text) and returns its folders. */
function siteWith(t, files) {
  const site = mkdtempSync(join(tmpdir(), 'sitemap-'))
  t.after(() => rmSync(site, { recursive: true, force: true }))
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(site, name)), { recursive: true })
    writeFileSync(join(site, name), text)
  }
  return { site, out: join(site, 'out'), read: name => readFileSync(join(site, 'out', name), 'utf8') }
}

const page = (...paths) => Object.fromEntries(paths.map(path => [`out/${path}index.html`, '<html></html>']))
const withText = (...paths) => ({ ...page(...paths), ...Object.fromEntries(paths.map(path => [`out/${path.slice(0, -1) || 'index'}.md`, 'x'])) })
const addresses = xml => [new XMLParser().parse(xml).urlset.url].flat().map(entry => entry.loc)

test('the sitemap lists home pages, posts, pages, categories and tags', (t) => {
  const { site, out, read } = siteWith(t, {
    'content/settings.yml': 'url: https://example.org/\nlanguages: [de, en]\n',
    ...withText('', 'en/', 'about/', '2/second/', '12/first/', 'en/12/the-first/'),
    ...page('category/news/', 'tag/日本/', 'en/category/news/')
  })
  assert.equal(writeSitemap(site, out), 9)
  const xml = read('sitemap.xml')
  assert.equal(XMLValidator.validate(xml), true)
  assert.deepEqual(addresses(xml).sort(), [
    '/', '/12/first/', '/2/second/', '/about/', '/category/news/', '/en/', '/en/12/the-first/', '/en/category/news/', '/tag/%E6%97%A5%E6%9C%AC/'
  ].map(path => `https://example.org${path}`).sort())
  assert.equal(read('robots.txt'), 'User-agent: *\nDisallow:\n\nSitemap: https://example.org/sitemap.xml\n')
})

test('what nobody should find through a search engine is left out', (t) => {
  const { site, out, read } = siteWith(t, {
    'content/settings.yml': 'url: https://example.org\n',
    ...withText('', '12/first/', 'admin/'),
    // Further pages of lists, the search, a short address, an old name of a post
    ...page('page/2/', 'category/news/page/2/', 'search/', '12/', '12/old-name/'),
    'out/category/old/index.html': '<meta http-equiv="refresh" content="0; url=/category/new/">',
    'out/moved/index.html': '<meta http-equiv="refresh" content="0; url=/about/">',
    'out/moved.md': 'x',
    'out/uploads/notes.md': 'x'
  })
  writeSitemap(site, out)
  assert.deepEqual(addresses(read('sitemap.xml')), ['https://example.org/', 'https://example.org/12/first/'])
  assert.doesNotMatch(read('robots.txt'), /admin/)
})

test('the words in front of categories and tags are the ones of the settings', (t) => {
  const { site, out, read } = siteWith(t, {
    'content/settings.yml': 'url: https://example.org\npermalinks:\n  categoryBase: topic\n',
    ...withText(''),
    ...page('topic/news/', 'category/news/')
  })
  writeSitemap(site, out)
  assert.deepEqual(addresses(read('sitemap.xml')), ['https://example.org/', 'https://example.org/topic/news/'])
})

test('without an address of the site there is neither file, the one of the host is enough', (t) => {
  const { site, out, read } = siteWith(t, { 'content/settings.yml': 'title: Blog\n', ...withText('') })
  assert.equal(writeSitemap(site, out), 0)
  assert.equal(existsSync(join(out, 'sitemap.xml')) || existsSync(join(out, 'robots.txt')), false)
  writeSitemap(site, out, 'blog.vercel.app')
  assert.deepEqual(addresses(read('sitemap.xml')), ['https://blog.vercel.app/'])
})

test('files the blog brings itself stay', (t) => {
  const { site, out, read } = siteWith(t, { 'content/settings.yml': 'url: https://example.org\n', ...withText(''), 'out/robots.txt': 'own', 'public/sitemap.xml': 'own' })
  writeSitemap(site, out)
  assert.equal(read('robots.txt'), 'own')
  assert.equal(existsSync(join(out, 'sitemap.xml')), false)
})
