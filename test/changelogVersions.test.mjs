import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { changelogVersions, newVersions } from '../layers/editor/shared/utils/changelog.ts'

test('the versions are read from the release notes', () => {
  assert.deepEqual(changelogVersions('# Release notes\n\nText.\n\n## 1.1.0 (2026-12-30)\r\n\n- One\r\n- Two\n\n## 1.0.0\n\n- First\n'), [
    { version: '1.1.0', date: '2026-12-30', changes: ['One', 'Two'] },
    { version: '1.0.0', date: '', changes: ['First'] }
  ])
})

test('every version of the software has a date and says something', () => {
  const versions = changelogVersions(readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8'))
  assert.ok(versions.length > 10)
  for (const entry of versions) assert.ok(entry.date && entry.changes.length, entry.version)
})

test('the news are the versions between the installed and the published one', () => {
  const versions = ['0.17.0', '0.16.0', '0.15.1', '0.15.0', '0.9.0', 'Unreleased'].map(version => ({ version, date: '', changes: [] }))
  assert.deepEqual(newVersions(versions, '0.15.0', '0.16.0').map(entry => entry.version), ['0.16.0', '0.15.1'])
  assert.deepEqual(newVersions(versions, '0.16.0', '0.16.0'), [])
})
