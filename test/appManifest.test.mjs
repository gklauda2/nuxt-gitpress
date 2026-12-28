import assert from 'node:assert/strict'
import { test } from 'node:test'
import { appManifest } from '../layers/editor/app/utils/appManifest.ts'

test('the App of a blog may write its files and workflows and nothing else', () => {
  const manifest = appManifest('https://www.example.org', '/admin/', '3f9a')
  assert.deepEqual(manifest.default_permissions, { contents: 'write', workflows: 'write', statuses: 'read' })
  // A private one can be authorized by its owner only, not by invited writers.
  assert.equal(manifest.public, true)
  assert.equal(manifest.hook_attributes.active, false)
  assert.equal(manifest.name, 'example editor 3f9a')
})

test('GitHub leads back into the administration, wherever it lives', () => {
  assert.equal(appManifest('https://a.org', '/admin/', 'x').redirect_url, 'https://a.org/admin/api/sign-in/app-created')
  assert.equal(appManifest('https://a.org', '/', 'x').redirect_url, 'https://a.org/api/sign-in/app-created')
  assert.equal(appManifest('https://a.org', '/admin', 'x').setup_url, 'https://a.org/admin/auth/github')
})

test('a long address still makes a name GitHub takes', () => {
  const { name } = appManifest('https://a-very-long-name-for-a-blog-indeed.vercel.app', '/admin/', '3f9a')
  assert.ok(name.length <= 34)
  assert.match(name, / editor 3f9a$/)
  assert.doesNotMatch(name, /- editor/)
})
