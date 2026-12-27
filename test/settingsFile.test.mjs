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
