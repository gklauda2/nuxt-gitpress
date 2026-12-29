// node --test test/
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { asList, asText } from '../layers/editor/shared/utils/contentFile.ts'

// Nuxt hands these to the file without an import.
globalThis.asText = asText
globalThis.asList = asList
const { serializeSettings, settingsDraftFromYaml } = await import('../layers/editor/shared/utils/settingsFile.ts')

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
