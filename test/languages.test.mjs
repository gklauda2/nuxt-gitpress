import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inLanguage, languageFolder, languagesOfSettings, preferredLanguage, splitLanguage } from '../languages.mjs'

test('a blog names its languages in one line or one per line', () => {
  assert.deepEqual(languagesOfSettings('title: A\nlanguages: [de, en]\n'), { languages: ['de', 'en'], main: 'de' })
  assert.deepEqual(languagesOfSettings('languages:\n  - de\n  - "en"\nmenu:\n  - label: x\n'), { languages: ['de', 'en'], main: 'de' })
})

test('the main language is the named one, else the first, and stands first', () => {
  assert.deepEqual(languagesOfSettings('language: en\nlanguages: [de, en, fr]\n'), { languages: ['en', 'de', 'fr'], main: 'en' })
  assert.equal(languagesOfSettings('language: it\nlanguages: [de, en]\n').main, 'de')
})

test('a blog with one language, or with unknown ones, has none to tell apart', () => {
  for (const text of ['', 'title: A\n', 'languages: [de]\n', 'languages: [de, xx]\n', 'languages: [de, de]\n']) {
    assert.deepEqual(languagesOfSettings(text), { languages: [], main: undefined })
  }
})

test('a list nested under another key is not the list of the blog', () => {
  assert.deepEqual(languagesOfSettings('other:\n  languages: [de, en]\n').languages, [])
})

test('the main language has no folder, the others one of their name', () => {
  assert.equal(languageFolder('', 'posts'), 'posts')
  assert.equal(languageFolder('en', 'posts'), 'en/posts')
})

test('an address is put into a language', () => {
  const languages = ['de', 'en']
  assert.equal(inLanguage('/about/', 'en', languages), '/en/about/')
  assert.equal(inLanguage('/', 'en', languages), '/en/')
  assert.equal(inLanguage('/about/#team', 'en', languages), '/en/about/#team')
})

test('the main language, files, other sites and addresses with a language stay as they are', () => {
  const languages = ['de', 'en']
  assert.equal(inLanguage('/about/', '', languages), '/about/')
  assert.equal(inLanguage('/uploads/2026/01/a.jpg', 'en', languages), '/uploads/2026/01/a.jpg')
  assert.equal(inLanguage('/feed.xml', 'en', languages), '/feed.xml')
  assert.equal(inLanguage('https://example.org/x', 'en', languages), 'https://example.org/x')
  assert.equal(inLanguage('//example.org/x', 'en', languages), '//example.org/x')
  assert.equal(inLanguage('/en/about/', 'en', languages), '/en/about/')
  assert.equal(inLanguage('/12/release-2.0/', 'en', languages), '/en/12/release-2.0/')
})

test('an address tells its language', () => {
  assert.deepEqual(splitLanguage('/en/about/', ['de', 'en']), { language: 'en', path: '/about/' })
  assert.deepEqual(splitLanguage('/en', ['de', 'en']), { language: 'en', path: '/' })
  assert.deepEqual(splitLanguage('/about/', ['de', 'en']), { language: undefined, path: '/about/' })
  assert.deepEqual(splitLanguage('/fr/about/', ['de', 'en']), { language: undefined, path: '/fr/about/' })
})

test('the first language of the browser the blog is written in is the preferred one', () => {
  assert.equal(preferredLanguage(['fr-FR', 'en-GB', 'de'], ['de', 'en']), 'en')
  assert.equal(preferredLanguage(['DE-at'], ['de', 'en']), 'de')
  assert.equal(preferredLanguage(['ja'], ['de', 'en']), undefined)
  assert.equal(preferredLanguage(undefined, ['de', 'en']), undefined)
})
