// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { asList, asText } from '../layers/editor/shared/utils/contentFile.ts'

// Nuxt hands these to the file without an import.
globalThis.asText = asText
globalThis.asList = asList
const { makeMainLanguage, serializeSettings, settingsDraftFromYaml } = await import('../layers/editor/shared/utils/settingsFile.ts')

const RAW = `title: A blog
postsPerPage: 10
languages: [en, de]
menu:
  - label: Home
    to: /
  - label: About
    to: /about/
  - label: Contact
    to: /contact/
translations:
  de:
    title: Ein Blog
    menu:
      - label: Start
        to: /
      - label: Über uns
        to: /ueber-uns/
      - label: Kontakt
        to: /contact/
`

test('a translated menu keeps the addresses of its own', () => {
  const draft = settingsDraftFromYaml(RAW)
  assert.deepEqual(draft.translations.de.menu, ['Start', 'Über uns', 'Kontakt'])
  assert.deepEqual(draft.translations.de.menuTo, ['', '/ueber-uns/', ''])
})

test('a language may be written in capitals', () => {
  const raw = RAW.replace('[en, de]', '[en, PT]').replace('  de:', '  PT:')
  const draft = settingsDraftFromYaml(raw)
  assert.deepEqual(draft.languages, ['en', 'pt'])
  assert.equal(draft.translations.pt.title, 'Ein Blog')
  assert.equal(serializeSettings(draft, raw), raw)
  draft.translations.pt.title = 'Um blog'
  const saved = serializeSettings(draft, raw)
  assert.match(saved, /title: Um blog/)
  assert.doesNotMatch(saved, /Ein Blog/)
  assert.equal(settingsDraftFromYaml(saved).translations.pt.title, 'Um blog')
})

test('saving without a change leaves the file as it is', () => {
  assert.equal(serializeSettings(settingsDraftFromYaml(RAW), RAW), RAW)
})

test('saving another field does not touch the translated menu', () => {
  const draft = settingsDraftFromYaml(RAW)
  draft.title = 'Another blog'
  assert.equal(serializeSettings(draft, RAW), RAW.replace('title: A blog', 'title: Another blog'))
})

test('a changed label keeps the address of the language', () => {
  const draft = settingsDraftFromYaml(RAW)
  draft.translations.de.menu[1] = 'Wir'
  const saved = settingsDraftFromYaml(serializeSettings(draft, RAW))
  assert.deepEqual(saved.translations.de.menu, ['Start', 'Wir', 'Kontakt'])
  assert.deepEqual(saved.translations.de.menuTo, ['', '/ueber-uns/', ''])
})

test('a menu in another order is matched by its targets', () => {
  const draft = settingsDraftFromYaml(RAW.replace('      - label: Start\n        to: /\n', '').replace('        to: /contact/\n', '        to: /contact/\n      - label: Start\n        to: /\n'))
  assert.deepEqual(draft.translations.de.menu, ['Start', '', 'Kontakt'])
})

test('the picture for sharing is written when set and left out when empty', () => {
  const draft = settingsDraftFromYaml(RAW)
  assert.equal(draft.shareImage, '')
  draft.shareImage = '/uploads/2026/12/share.jpg'
  const saved = serializeSettings(draft, RAW)
  assert.match(saved, /^shareImage: \/uploads\/2026\/12\/share\.jpg$/m)
  const again = settingsDraftFromYaml(saved)
  assert.equal(again.shareImage, '/uploads/2026/12/share.jpg')
  again.shareImage = ''
  assert.doesNotMatch(serializeSettings(again, saved), /shareImage/)
})

test('a language the software has no texts for survives saving', () => {
  const raw = RAW.replace('[en, de]', '[en, de, cy]')
  const draft = settingsDraftFromYaml(raw)
  assert.deepEqual(draft.languages, ['en', 'de', 'cy'])
  draft.languages = ['en', 'cy', 'de']
  assert.match(serializeSettings(draft, raw), /languages: \[\s*en, cy, de\s*\]/)
})

test('taking a language out keeps its texts for the day it comes back', () => {
  const draft = settingsDraftFromYaml(RAW)
  draft.languages = ['en']
  const saved = serializeSettings(draft, RAW)
  assert.match(saved, /^language: en$/m)
  assert.doesNotMatch(saved, /^languages:/m)
  const again = settingsDraftFromYaml(saved)
  assert.deepEqual(again.languages, ['en'])
  again.languages = ['en', 'de']
  assert.equal(again.translations.de.title, 'Ein Blog')
  const back = serializeSettings(again, saved)
  assert.doesNotMatch(back, /^language:/m)
  assert.equal(settingsDraftFromYaml(back).translations.de.menuTo[1], '/ueber-uns/')
})

test('the one language of a blog is written only once it is chosen', () => {
  const raw = 'title: A\npostsPerPage: 10\n'
  const draft = settingsDraftFromYaml(raw)
  assert.deepEqual(draft.languages, [])
  assert.equal(serializeSettings(draft, raw), raw)
  draft.languages = ['vi']
  assert.match(serializeSettings(draft, raw), /^language: vi$/m)
})

test('a language that becomes the main one trades its texts with the one before', () => {
  const raw = RAW.replace('[en, de]', '[en, de, fr]').replace('title: A blog', 'title: A blog\ntagline: Of mine')
  const draft = settingsDraftFromYaml(raw)
  draft.translations.fr ??= { title: '', tagline: '', footer: '', menu: ['', '', ''], menuTo: ['', '', ''] }
  makeMainLanguage(draft, 'de')
  const saved = serializeSettings(draft, raw)
  const again = settingsDraftFromYaml(saved)
  assert.deepEqual(again.languages, ['de', 'en', 'fr'])
  assert.equal(again.title, 'Ein Blog')
  // No German tagline: the one there was stays for all.
  assert.equal(again.tagline, 'Of mine')
  assert.deepEqual(again.menu, [{ label: 'Start', to: '/' }, { label: 'Über uns', to: '/ueber-uns/' }, { label: 'Kontakt', to: '/contact/' }])
  // French had no texts and showed the English ones; it still does.
  for (const code of ['en', 'fr']) {
    assert.equal(again.translations[code].title, 'A blog')
    assert.deepEqual(again.translations[code].menu, ['Home', 'About', 'Contact'])
    assert.deepEqual(again.translations[code].menuTo, ['', '/about/', ''])
  }
  assert.equal(again.translations.de, undefined)
  // And back.
  makeMainLanguage(again, 'en')
  assert.equal(again.title, 'A blog')
  assert.equal(again.menu[1].to, '/about/')
})

test('the main language before keeps its texts when it is taken out at once', () => {
  for (const [list, left] of [['[en, de]', ['de']], ['[en, de, fr]', ['de', 'fr']]]) {
    const raw = RAW.replace('[en, de]', list)
    const draft = settingsDraftFromYaml(raw)
    makeMainLanguage(draft, 'de')
    draft.languages = draft.languages.filter(code => code !== 'en')
    const again = settingsDraftFromYaml(serializeSettings(draft, raw))
    assert.deepEqual(again.languages, left)
    assert.equal(again.title, 'Ein Blog')
    assert.equal(again.translations.en.title, 'A blog')
    assert.deepEqual(again.translations.en.menu, ['Home', 'About', 'Contact'])
    assert.equal(again.translations.de, undefined)
  }
})

test('a blog with one language takes the texts another one left', () => {
  const raw = RAW.replace('languages: [en, de]', 'language: en')
  const draft = settingsDraftFromYaml(raw)
  makeMainLanguage(draft, 'de')
  const saved = serializeSettings(draft, raw)
  const again = settingsDraftFromYaml(saved)
  assert.deepEqual(again.languages, ['de'])
  assert.equal(again.title, 'Ein Blog')
  assert.equal(again.translations.en.title, 'A blog')
  assert.equal(again.translations.de, undefined)
  // English comes back as a translation, and the German title can be changed.
  again.title = 'Neuer Titel'
  again.languages = ['de', 'en']
  const both = settingsDraftFromYaml(serializeSettings(again, saved))
  assert.equal(both.title, 'Neuer Titel')
  assert.equal(both.translations.de, undefined)
  makeMainLanguage(both, 'en')
  assert.equal(both.title, 'A blog')
  assert.equal(both.translations.de.title, 'Neuer Titel')
})

test('one language named wrongly is only renamed', () => {
  const raw = 'title: Mein Blog\npostsPerPage: 10\nlanguage: en\n'
  const draft = settingsDraftFromYaml(raw)
  makeMainLanguage(draft, 'cy')
  assert.equal(serializeSettings(draft, raw), raw.replace('en', 'cy'))
})

test('a main language the file did not name keeps its texts as well', () => {
  const raw = 'title: Mein Blog\npostsPerPage: 10\n'
  const draft = settingsDraftFromYaml(raw)
  draft.languages = ['de', 'en']
  draft.translations.en = { title: 'My blog', tagline: '', footer: '', menu: [], menuTo: [] }
  makeMainLanguage(draft, 'en')
  draft.languages = ['en']
  const again = settingsDraftFromYaml(serializeSettings(draft, raw))
  assert.equal(again.title, 'My blog')
  assert.equal(again.translations.de.title, 'Mein Blog')
})

test('only a hidden icon of the feed is written down', () => {
  const draft = settingsDraftFromYaml(RAW)
  assert.equal(draft.feedIcon, true)
  draft.feedIcon = false
  const saved = serializeSettings(draft, RAW)
  assert.match(saved, /^feedIcon: false$/m)
  const again = settingsDraftFromYaml(saved)
  assert.equal(again.feedIcon, false)
  again.feedIcon = true
  assert.equal(serializeSettings(again, saved), RAW)
})

test('what stands below a list is in the file only if it is not the numbers', () => {
  const raw = 'title: A\npostsPerPage: 10\n'
  const draft = settingsDraftFromYaml(raw)
  assert.equal(draft.pagination, 'numbers')
  assert.equal(serializeSettings(draft, raw), raw)
  draft.pagination = 'more'
  const saved = serializeSettings(draft, raw)
  assert.match(saved, /^pagination: more$/m)
  assert.equal(settingsDraftFromYaml(saved).pagination, 'more')
  assert.equal(serializeSettings({ ...draft, pagination: 'numbers' }, saved), raw)
})
