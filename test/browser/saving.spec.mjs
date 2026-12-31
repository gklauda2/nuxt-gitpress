// Saving, publishing, and what becomes of work that was not saved.
import { expect, POST, postFile, test } from './fixtures.mjs'

test('a new post is saved as a draft, published and taken back', async ({ page, editor, github }) => {
  await page.goto('/post/new')
  await page.getByRole('textbox', { name: 'Title' }).fill('Hello world')
  await page.getByLabel('Date').fill('2026-03-04')
  await editor.text.click()
  await page.keyboard.type('The first words.')
  await editor.button('Save draft').click()
  await editor.committed(1)

  const path = 'content/posts/2026-03-04-hello-world.md'
  expect(github.log()[0].files).toEqual([path])
  expect(github.text(path)).toContain('draft: true')
  expect(github.text(path)).toMatch(/\n---\n\nThe first words\.\n$/)
  await expect(page).toHaveURL(/\/post\/2026-03-04-hello-world$/)

  await editor.button('Publish').click()
  await editor.committed(2)
  expect(github.text(path)).not.toContain('draft:')

  await editor.button('More options').click()
  await page.getByRole('menuitem', { name: 'Switch back to draft' }).click()
  await editor.committed(3)
  expect(github.text(path)).toContain('draft: true')
  await expect(editor.button('Publish')).toBeEnabled()
})

test('Ctrl+S saves', async ({ page, editor }) => {
  await editor.open('Text.')
  await editor.typeAtEnd(' More.')
  await page.keyboard.press('Control+s')
  await editor.committed(1)
  expect(editor.file()).toBe(postFile('Text. More.'))
})

test('what is typed after saving is saved the next time', async ({ page, editor }) => {
  await editor.open('Text.')
  await editor.typeAtEnd(' One.')
  await page.keyboard.press('Control+s')
  await editor.committed(1)
  await page.keyboard.type(' Two.')
  await expect(editor.unsaved).toBeVisible()
  await page.keyboard.press('Control+s')
  await editor.committed(2)
  expect(editor.file()).toBe(postFile('Text. One. Two.'))
})

test('what is typed while a save is under way is not taken for saved', async ({ page, editor, github }) => {
  await editor.open('Text.')
  await editor.typeAtEnd(' One.')
  const release = github.hold()
  const saving = page.waitForRequest(request => request.method() === 'PUT')
  await page.keyboard.press('Control+s')
  await saving
  await page.keyboard.type(' Two.')
  // From here on only the save itself can keep a copy of the new words.
  await editor.kept('Text. One. Two.')
  release()
  await expect(page.getByText('Saved', { exact: true }).first()).toBeVisible()
  expect(editor.file()).toBe(postFile('Text. One.'))
  await expect(editor.unsaved).toBeVisible()
  await editor.kept('Text. One. Two.')
  await page.keyboard.press('Control+s')
  await editor.committed(2)
  expect(editor.file()).toBe(postFile('Text. One. Two.'))
})

test('another date moves the file in one commit', async ({ page, editor, github }) => {
  await editor.open('Text.')
  await editor.button('Post details').click()
  await page.getByLabel('Date').fill('2026-01-05')
  await editor.button('Update').click()
  await editor.committed(1)
  const moved = 'content/posts/2026-01-05-a-post.md'
  expect(github.log()[0].files).toEqual([POST, moved])
  expect(github.text(POST)).toBeUndefined()
  expect(github.text(moved)).toBe(postFile('Text.', { date: '"2026-01-05"' }))
})

test('what somebody else saved in the meantime is not overwritten', async ({ page, editor, github }) => {
  await editor.open('Text.')
  await editor.typeAtEnd(' Mine.')
  const theirs = postFile('Text. Theirs.')
  github.commit('Somebody else', { [POST]: theirs })
  await editor.button('Update').click()
  await expect(page.getByText('The file has been changed elsewhere in the meantime.', { exact: false }).first()).toBeVisible()
  expect(editor.file()).toBe(theirs)
  expect(github.log()).toHaveLength(1)
  // And the own words are still there.
  await expect(editor.unsaved).toBeVisible()
  await expect(editor.text).toContainText('Text. Mine.')
})

test('nor is it removed when the file moves to another date', async ({ page, editor, github }) => {
  await editor.open('Text.')
  await editor.button('Post details').click()
  await page.getByLabel('Date').fill('2026-01-05')
  const theirs = postFile('Text. Theirs.')
  github.commit('Somebody else', { [POST]: theirs })
  await editor.button('Update').click()
  // The editor tries again for a few seconds before it gives up.
  await expect(page.getByText('Not saved', { exact: true }).first()).toBeVisible({ timeout: 25_000 })
  await expect(page.getByText('The file has been changed elsewhere in the meantime.', { exact: false }).first()).toBeVisible()
  expect(editor.file()).toBe(theirs)
  expect(github.log()).toHaveLength(1)
  await expect(editor.unsaved).toBeVisible()
})

test('a post saved meanwhile stays when another one moves', async ({ page, editor, github }) => {
  await editor.open('Text.')
  await editor.button('Post details').click()
  await page.getByLabel('Date').fill('2026-01-05')
  // It arrives after the editor has read the branch and before it moves it.
  const other = 'content/posts/2026-02-02-other.md'
  await page.route('**/git/refs/heads/main', async (route) => {
    github.commit('Somebody else', { [other]: postFile('Other.') })
    await route.continue()
  }, { times: 1 })
  await editor.button('Update').click()
  await expect.poll(() => github.log().length, { timeout: 25_000 }).toBe(2)
  expect(github.text(other)).toBe(postFile('Other.'))
  expect(github.text('content/posts/2026-01-05-a-post.md')).toBe(postFile('Text.', { date: '"2026-01-05"' }))
})

/** Unsaved words, long enough on the screen to be kept in the browser. */
async function leaveUnsaved(page, editor) {
  await editor.open('Text.')
  await editor.typeAtEnd(' Unsaved.')
  await editor.kept('Text. Unsaved.')
  const questions = []
  page.once('dialog', (dialog) => {
    questions.push(dialog.type())
    return dialog.accept()
  })
  await page.reload()
  // The browser asks before it lets the words go.
  expect(questions).toEqual(['beforeunload'])
  await expect(page.getByText('Unsaved changes found').first()).toBeVisible()
  await expect(editor.text).toHaveText('Text.')
}

test('unsaved words are offered after a reload and can be restored', async ({ page, editor, github }) => {
  await leaveUnsaved(page, editor)
  await editor.button('Restore').click()
  await expect(editor.text).toHaveText('Text. Unsaved.')
  expect(github.log()).toEqual([])
  await editor.button('Update').click()
  await editor.committed(1)
  expect(editor.file()).toBe(postFile('Text. Unsaved.'))
  await page.reload()
  await expect(editor.text).toHaveText('Text. Unsaved.')
  await expect(page.getByText('Unsaved changes found')).toHaveCount(0)
})

test('unsaved words that are discarded are not offered again', async ({ page, editor }) => {
  await leaveUnsaved(page, editor)
  await editor.button('Discard').click()
  await page.reload()
  await expect(editor.text).toHaveText('Text.')
  await page.waitForTimeout(500)
  await expect(page.getByText('Unsaved changes found')).toHaveCount(0)
})

test('leaving with unsaved words asks first', async ({ page, editor }) => {
  await editor.open('Text.')
  await editor.typeAtEnd(' Unsaved.')
  await expect(editor.unsaved).toBeVisible()

  const questions = []
  let answer = false
  page.on('dialog', async (dialog) => {
    questions.push(dialog.message())
    await (answer ? dialog.accept() : dialog.dismiss())
  })
  const away = page.getByRole('navigation', { name: 'Administration menu' }).getByRole('link', { name: 'Posts', exact: true })
  await away.click()
  await expect.poll(() => questions.length).toBe(1)
  expect(questions[0]).toContain('unsaved changes')
  await expect(editor.text).toHaveText('Text. Unsaved.')
  await expect(page).toHaveURL(/\/post\//)

  answer = true
  await away.click()
  await expect(page).not.toHaveURL(/\/post\//)
})
