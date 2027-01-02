// The settings of the blog: what the form leaves behind in the file.
import { expect, test } from './fixtures.mjs'

const FILE = 'content/settings.yml'

test('a button can take the place of the page numbers, and give it back', async ({ page, github }) => {
  await page.goto('/settings')
  const choice = page.getByRole('radiogroup', { name: 'Below the list' })
  await expect(choice.getByRole('radio', { name: 'Page numbers' })).toBeChecked()

  await choice.getByRole('radio', { name: '“Load more” button' }).click()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect.poll(() => github.text(FILE)).toContain('pagination: more')

  await page.reload()
  await expect(choice.getByRole('radio', { name: '“Load more” button' })).toBeChecked()
  await choice.getByRole('radio', { name: 'Page numbers' }).click()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect.poll(() => github.text(FILE)).not.toContain('pagination')
  expect(github.text(FILE)).toContain('title: Test')
})

// Whether the blog asks for the software by its old name is found out while
// building, so the page says so here on its behalf.
const fromBefore = page => page.route(url => url.pathname === '/posts' || url.pathname === '/', async (route) => {
  const answer = await route.fetch()
  await route.fulfill({ response: answer, body: (await answer.text()).replace('formerName:false', 'formerName:true') })
})
const OLD_BLOG = {
  'content/settings.yml': 'title: Test\n',
  'content/posts/2026-01-01-nuxt-gitpress.md': '---\npostId: 1\ntitle: About nuxt-gitpress\ndate: "2026-01-01"\n---\n\nnuxt-gitpress\n',
  'package.json': '{\n  "scripts": {\n    "build": "gitpress build --one-project"\n  },\n  "dependencies": {\n    "nuxt-gitpress": "^0.22.0"\n  }\n}\n',
  'nuxt.config.ts': 'import { layers } from \'nuxt-gitpress\'\n\nexport default defineNuxtConfig({ extends: layers() })\n',
  '.github/workflows/update.yml': 'run: npm install nuxt-gitpress@latest\n'
}

test('a blog takes on the new name of the software in one commit', async ({ page, github }) => {
  github.reset(OLD_BLOG)
  await fromBefore(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Move now' }).click()
  await expect.poll(() => github.log().length).toBe(1)
  expect(github.log()[0]).toEqual({ message: 'Moved from nuxt-gitpress to PlainPress', files: ['.github/workflows/update.yml', 'nuxt.config.ts', 'package.json'] })
  expect(github.text('package.json')).toContain('"build": "plainpress build --one-project"')
  expect(github.text('nuxt.config.ts')).toContain('from \'plainpress\'')
  // Being built, it is not offered again.
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Posts' }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: 'Move now' })).toBeHidden()
})

test('where somebody has moved already, nothing is committed', async ({ page, github }) => {
  github.reset({ ...OLD_BLOG, 'package.json': '{\n  "dependencies": {\n    "plainpress": "^0.23.0"\n  }\n}\n' })
  await fromBefore(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Move now' }).click()
  await expect(page.getByText('Moved from nuxt-gitpress to PlainPress').first()).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
  expect(github.log()).toEqual([])
})

test('whoever closes the notice is not asked again', async ({ page, github }) => {
  github.reset(OLD_BLOG)
  await fromBefore(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Move now' }).waitFor()
  await page.getByRole('button', { name: 'Close' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Posts' }).first()).toBeVisible()
  await page.waitForTimeout(1000)
  await expect(page.getByRole('button', { name: 'Move now' })).toBeHidden()
  expect(github.log()).toEqual([])
})

test('a blog that looks different stays untouched and is shown the guide', async ({ page, github }) => {
  github.reset({ ...OLD_BLOG, 'nuxt.config.ts': 'export default {}\n' })
  await fromBefore(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Move now' }).click()
  await expect(page.getByRole('link', { name: 'Open the guide' })).toBeVisible()
  expect(github.log()).toEqual([])
  // It may have been the connection: the next visit offers it again.
  await page.reload()
  await expect(page.getByRole('button', { name: 'Move now' })).toBeVisible()
})
