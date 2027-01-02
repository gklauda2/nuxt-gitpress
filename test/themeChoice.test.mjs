// node --test test/
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { bundledThemes, defaultTheme, layers, themeFolders, themeOf } from '../index.mjs'
import { DEFAULT_THEME, THEME_PREVIEW, themeLabel, themeNames, themeOfSettings } from '../theme-choice.mjs'

test('the theme is read from the settings without parsing the file', () => {
  assert.equal(themeOfSettings('title: A blog\ntheme: graphene\n'), 'graphene')
  assert.equal(themeOfSettings('theme: "twenty-twelve"   # the old look\n'), 'twenty-twelve')
  assert.equal(themeOfSettings("theme: 'one'\r\ntitle: x\r\n".replace(/\r/g, '')), 'one')
  assert.equal(themeOfSettings('title: x\n'), undefined)
  // Only the key at the start of a line counts, not one deeper in the file.
  assert.equal(themeOfSettings('menu:\n  theme: nested\n'), undefined)
  // A name that could leave the folder is no name.
  assert.equal(themeOfSettings('theme: ../elsewhere\n'), undefined)
  assert.equal(themeOfSettings('theme: Mixed\n'), undefined)
})

test('only folders that can be themes are offered', () => {
  assert.deepEqual(themeNames(['graphene', '.git', 'Twelve', 'a b', 'classic', 'classic']), ['classic', 'graphene'])
})

test('a theme is called by the words of its folder', () => {
  assert.equal(themeLabel('twenty-twelve'), 'Twenty Twelve')
  assert.equal(themeLabel('hiero'), 'Hiero')
})

test('every theme of the package has a picture for the choice', () => {
  const names = themeNames(readdirSync(bundledThemes))
  assert.ok(names.includes(DEFAULT_THEME) && names.length > 1)
  for (const name of names) {
    assert.ok(readdirSync(join(bundledThemes, name)).some(file => THEME_PREVIEW.test(file)), `${name} has no screenshot`)
  }
})

function withSite(run) {
  const site = mkdtempSync(join(tmpdir(), 'plainpress-themes-'))
  const before = process.env.PLAINPRESS_THEME
  delete process.env.PLAINPRESS_THEME
  try {
    mkdirSync(join(site, 'content'))
    run(site, text => writeFileSync(join(site, 'content', 'settings.yml'), text))
  }
  finally {
    if (before === undefined) delete process.env.PLAINPRESS_THEME
    else process.env.PLAINPRESS_THEME = before
    rmSync(site, { recursive: true, force: true })
  }
}

test('the settings of the blog choose among the themes of the package and its own', () => {
  withSite((site, settings) => {
    mkdirSync(join(site, 'themes', 'classic'), { recursive: true })
    const folders = themeFolders(site)
    assert.equal(folders.get('classic'), join(site, 'themes', 'classic'))
    assert.equal(folders.get(DEFAULT_THEME), defaultTheme)

    settings('title: A blog\ntheme: classic\n')
    assert.equal(themeOf({ site }), join(site, 'themes', 'classic'))
    settings(`title: A blog\ntheme: ${DEFAULT_THEME}\n`)
    assert.equal(themeOf({ site, fallback: './theme' }), defaultTheme)
  })
})

test('a theme of the blog wins over one of the package with the same name', () => {
  withSite((site, settings) => {
    mkdirSync(join(site, 'themes', 'hiero'), { recursive: true })
    settings('theme: hiero\n')
    assert.equal(themeOf({ site }), join(site, 'themes', 'hiero'))
  })
})

test('without an entry, or with one that names nothing, the usual theme is built', () => {
  withSite((site, settings) => {
    settings('title: A blog\n')
    assert.equal(themeOf({ site }), defaultTheme)
    assert.equal(themeOf({ site, fallback: './theme' }), './theme')
    settings('title: A blog\ntheme: gone\n')
    assert.equal(themeOf({ site, fallback: './theme' }), './theme')
  })
})

test('the environment wins over the settings, to try a look', () => {
  withSite((site, settings) => {
    settings('theme: hiero\n')
    mkdirSync(join(site, 'themes', 'classic'), { recursive: true })
    process.env.PLAINPRESS_THEME = 'classic'
    assert.equal(themeOf({ site }), join(site, 'themes', 'classic'))
  })
})

test('the layers put the theme first and the editor only where asked for', () => {
  assert.equal(layers({ admin: false }).length, 2)
  assert.equal(layers({ admin: true }).length, 3)
})
