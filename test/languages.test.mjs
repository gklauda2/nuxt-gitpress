import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CONTENT_LANGUAGES, INTERFACE_LANGUAGES, addressPart, administrationLanguages, inLanguage, languageFolder, languagesOfSettings, latinLetters, preferredLanguage, splitLanguage, textDirection } from '../languages.mjs'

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
  assert.equal(preferredLanguage(['pt-BR'], ['pt', 'pt-br']), 'pt-br')
  assert.equal(preferredLanguage(['pt-PT'], ['pt-br', 'pt']), 'pt')
  assert.equal(preferredLanguage(['pt-BR'], ['en', 'pt']), 'pt')
  assert.equal(preferredLanguage(['pt'], ['en', 'pt-br']), 'pt-br')
})

test('Arabic is written from right to left, everything else from left to right', () => {
  assert.equal(textDirection('ar'), 'rtl')
  assert.equal(textDirection('ar-EG'), 'rtl')
  for (const code of ['en', 'tr', 'de-DE', '', undefined]) assert.equal(textDirection(code), 'ltr')
})

test('a blog can be written in Arabic beside other languages', () => {
  assert.deepEqual(languagesOfSettings('languages: [en, ar]\n'), { languages: ['en', 'ar'], main: 'en' })
})

test('Arabic letters and digits become Latin ones, vowel signs go, other text stays', () => {
  assert.equal(latinLetters('أخبار المدينة'), 'akhbar almdyna')
  assert.equal(latinLetters('مَدْرَسَة ٢٠٢٦'), 'mdrsa 2026')
  assert.equal(latinLetters('Über Nuxt – Žižkov'), 'Über Nuxt – Žižkov')
})

const keysOf = (value, path = '') => Object.entries(value).flatMap(([key, entry]) => typeof entry === 'object' ? keysOf(entry, `${path}${key}.`) : `${path}${key}`).sort()
const textsOf = (layer, code) => JSON.parse(readFileSync(new URL(`../layers/${layer}/i18n/locales/${code}.json`, import.meta.url), 'utf8'))

test('every language of the public pages has the same texts', () => {
  for (const code of new Set([...CONTENT_LANGUAGES, ...INTERFACE_LANGUAGES])) assert.deepEqual(keysOf(textsOf('core', code)), keysOf(textsOf('core', 'en')), code)
})

test('every language of the administration has the same texts', () => {
  for (const code of INTERFACE_LANGUAGES) assert.deepEqual(keysOf(textsOf('editor', code)), keysOf(textsOf('editor', 'en')), code)
})

test('a blog has one Portuguese, the administration two', () => {
  assert.deepEqual(languagesOfSettings('languages: [en, pt-br, pt]').languages, ['en', 'pt'])
  assert.ok(INTERFACE_LANGUAGES.includes('pt-br'))
})

test('the administration speaks its own languages and those a site has added', () => {
  assert.deepEqual(administrationLanguages(['en', 'ar', 'pt-br', 'vi', 'hu']), ['en', 'ar', 'pt-br', 'hu'])
})

test('an address with a country in its language', () => {
  assert.deepEqual(splitLanguage('/pt-br/sobre/', ['en', 'pt-br']), { language: 'pt-br', path: '/sobre/' })
  assert.deepEqual(splitLanguage('/my-page/', ['en', 'pt-br']), { language: undefined, path: '/my-page/' })
})

test('a name in signs keeps them where that is asked for', () => {
  assert.equal(addressPart('日本のニュース', true), '日本のニュース')
  assert.equal(addressPart('ガイド 2026', true), 'ガイド-2026')
  assert.equal(addressPart('한국 소식', true), '한국-소식')
  assert.equal(addressPart('Größe', true), 'groesse')
  assert.equal(addressPart('Новости', true), '')
})

test('addresses of categories and tags', () => {
  const slugs = {
    'Über uns & Größe': 'ueber-uns-groesse',
    'Čeština / Žižkov': 'cestina-zizkov',
    'C++ 2026': 'c-2026',
    '日本': '',
    'Małe Łódź': 'male-lodz',
    'Işık ve kadın': 'isik-ve-kadin',
    'İstanbul': 'istanbul',
    'Færøerne': 'faeroerne',
    'Ǿre Ǽ': 'ore-ae',
    'Đorđe': 'dorde',
    'חדשות העיר': 'hdshvt-hayr',
    'שָׁלוֹם': 'shlvm',
    'צה"ל 2026': 'tshl-2026',
    'أخبار 2026': 'akhbar-2026',
    'ما الذي يقدّمه Nuxt': 'ma-aldhy-yqdmh-nuxt',
    // The shapes a PDF brings, and letters of Persian, Urdu and Kurdish.
    'ﻛﺘﺎﺏ': 'ktab',
    'ڤيديو': 'vydyw',
    'خانۀ ما': 'khanh-ma',
    'ہے': 'hy',
    'پښتو': 'pshtw',
    'سنڌي': 'sndhy'
  }
  for (const [name, slug] of Object.entries(slugs)) assert.equal(addressPart(name), slug, name)
  assert.equal(addressPart('إيران'.normalize('NFD')), addressPart('إيران'))
})
