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
