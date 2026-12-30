// node --test test/
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { changelogEntry, changelogSection, versionsOf, withSection } from '../scripts/changelog.mjs'

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8')

test('the version of the package has its section in the release notes, on top', () => {
  assert.equal(versionsOf(read('CHANGELOG.md'))[0], JSON.parse(read('package.json')).version)
})

test('the release notes travel with the package', () => {
  assert.ok(JSON.parse(read('package.json')).files.includes('CHANGELOG.md'))
})

test('a commit leaves its title, its own sentence or nothing', () => {
  assert.equal(changelogEntry('Posts load faster\n\nBecause of this and that.'), 'Posts load faster')
  assert.equal(changelogEntry('Refactor the store\n\nWhy.\n\nChangelog: Posts load faster\nCo-Authored-By: X'), 'Posts load faster')
  assert.equal(changelogEntry('Tests for the store\n\nChangelog: none'), undefined)
  assert.equal(changelogEntry('Version 1.2.3'), undefined)
  assert.equal(changelogEntry('Versions of a post can be restored'), 'Versions of a post can be restored')
})

test('a new section goes on top, below the introduction', () => {
  const section = changelogSection('1.1.0', '2027-01-02', ['B', 'Tests\n\nChangelog: none', 'B', 'C'])
  assert.equal(section, '## 1.1.0 (2027-01-02)\n\n- B\n- C\n')
  const notes = withSection('# Notes\n\nIntro.\n\n## 1.0.0 (2027-01-01)\n\n- A\n', '1.1.0', section)
  assert.equal(notes, '# Notes\n\nIntro.\n\n## 1.1.0 (2027-01-02)\n\n- B\n- C\n\n## 1.0.0 (2027-01-01)\n\n- A\n')
  assert.deepEqual(versionsOf(notes), ['1.1.0', '1.0.0'])
})

test('a version without anything to say, or named twice, is refused', () => {
  assert.throws(() => changelogSection('1.1.0', '2027-01-02', ['Tests\n\nChangelog: none']))
  assert.throws(() => withSection('## 1.0.0 (x)\n', '1.0.0', '## 1.0.0 (y)\n'))
})
