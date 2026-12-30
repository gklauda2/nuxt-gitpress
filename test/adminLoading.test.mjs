import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'

// The administration loads from GitHub, which can take seconds. A screen that
// waits for it (`await useAsyncData`) keeps the one before it standing, and
// the click seems to do nothing: it has to use `useLazyAsyncData` and show
// that it is loading (LoadedScreen.vue).
// Runs only in the iframe of the theme assistant, never as a screen. The
// preview reports itself complete once everything in it has loaded, and the
// assistant shows a progress bar over it until then.
const IN_PREVIEW = [join('components', 'ThemeSamplePage.vue')]

test('no screen of the administration waits for its data before it opens', () => {
  const root = new URL('../layers/editor/app/', import.meta.url)
  const waiting = ['pages', 'components', 'layouts', 'composables'].flatMap((folder) => {
    const files = readdirSync(new URL(folder, root), { recursive: true }).filter(name => /\.(vue|ts)$/.test(name))
    return files
      .filter(name => /await\s+use(?:Lazy)?(?:AsyncData|Fetch)\b/.test(readFileSync(new URL(join(folder, name).replaceAll('\\', '/').replaceAll('[', '%5B').replaceAll(']', '%5D'), root), 'utf8')))
      .map(name => join(folder, name))
  })
  assert.deepEqual(waiting.filter(name => !IN_PREVIEW.includes(name)), [])
})
