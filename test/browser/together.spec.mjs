// Two people at the same post: who may write, and what becomes of both texts
// where the second one saves over the first.
import { expect, POST, postFile, test } from './fixtures.mjs'

const ADDRESS = '/post/2026-01-02-a-post'
const notice = (page, title) => page.getByRole('dialog', { name: title })
const textOf = page => page.locator('.ProseMirror')
/** What a window does by itself after half a minute, or when it is looked at again. */
const report = page => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

test.describe('the same post in two windows', () => {
  test('the second one can look, but not write', async ({ page, editor, colleague }) => {
    await editor.open('Text.')
    await colleague.goto(ADDRESS)
    const dialog = notice(colleague, 'writer is editing this right now')
    await dialog.getByRole('button', { name: 'View only' }).click()
    await expect(dialog).toBeHidden()
    await expect(colleague.getByText('writer is editing this right now')).toBeVisible()
    await textOf(colleague).click({ force: true })
    await colleague.keyboard.type('No.')
    await expect(textOf(colleague)).toHaveText('Text.')
    await editor.typeAtEnd(' More.')
    await page.keyboard.press('Control+s')
    await editor.committed(1)
  })

  test('whoever takes over gets what was saved, and the other one keeps the rest', async ({ page, editor, colleague, github }) => {
    await editor.open('Text.')
    await colleague.goto(ADDRESS)
    await expect(notice(colleague, 'writer is editing this right now')).toBeVisible()
    await editor.typeAtEnd(' Saved.')
    await page.keyboard.press('Control+s')
    await editor.committed(1)
    await page.keyboard.type(' Unsaved.')
    await editor.kept('Text. Saved. Unsaved.')

    await colleague.getByRole('button', { name: 'Take over' }).click()
    await expect(notice(colleague, 'writer is editing this right now')).toBeHidden()
    await expect(textOf(colleague)).toHaveText('Text. Saved.')

    await report(page)
    await notice(page, 'colleague has taken over').getByRole('button', { name: 'View only' }).click()
    await expect(editor.text).toHaveText('Text. Saved. Unsaved.')
    await page.keyboard.press('Control+s')
    await expect(editor.button('Update')).toBeDisabled()

    await textOf(colleague).locator('p').last().click()
    await colleague.keyboard.press('Control+End')
    await colleague.keyboard.type(' Theirs.')
    await colleague.keyboard.press('Control+s')
    await expect.poll(() => github.log().length).toBe(2)
    expect(editor.file()).toBe(postFile('Text. Saved. Theirs.'))
    // Leaving asks nothing: the copy is in the browser.
    await editor.kept('Text. Saved. Unsaved.')
    const questions = []
    page.on('dialog', (dialog) => {
      questions.push(dialog.type())
      return dialog.accept()
    })
    await page.reload()
    expect(questions).toEqual([])

    // Looking again, the copy is offered while the other one goes on writing.
    // What they save until it is taken up must not be lost with it.
    const restore = page.getByRole('button', { name: 'Restore', exact: true, includeHidden: true })
    await expect(restore).toBeVisible()
    await colleague.keyboard.type(' Later.')
    await colleague.keyboard.press('Control+s')
    await expect.poll(() => github.log().length).toBe(3)
    await page.getByRole('button', { name: 'Take over' }).click()
    await expect(editor.text).toHaveText('Text. Saved. Theirs. Later.')
    await restore.click()
    const merge = notice(page, 'Both versions changed the same places')
    await merge.getByRole('radio', { name: 'Both' }).click()
    await merge.getByRole('button', { name: 'Apply' }).click()
    await expect(editor.text).toContainText('Theirs. Later.')
    await expect(editor.text).toContainText('Unsaved.')
  })

  test('two windows of one browser do not write over each other', async ({ page, context, editor }) => {
    await editor.open('Text.')
    const second = await context.newPage()
    await second.goto(ADDRESS)
    await expect(notice(second, 'You have this open in another window')).toBeVisible()
    await editor.typeAtEnd(' First.')
    await editor.kept('Text. First.')
    await second.getByRole('button', { name: 'Take over' }).click()
    await expect(second.getByRole('dialog')).toHaveCount(0)
    await report(page)
    await expect(notice(page, 'You are now editing this in another window')).toBeVisible()
    await page.close()

    await textOf(second).locator('p').last().click()
    await second.keyboard.press('Control+End')
    await second.keyboard.type(' Second.')
    await second.keyboard.press('Control+s')
    await expect(second.getByText('Saved', { exact: true }).first()).toBeVisible()
    await second.reload()
    await expect(second.getByText('Unsaved changes found').first()).toBeVisible()
    await second.getByRole('button', { name: 'Restore', exact: true }).click()
    const merge = notice(second, 'Both versions changed the same places')
    await expect(merge).toContainText('First.')

    // Leaving the question open is no decision: the copy is still on offer.
    await merge.getByRole('button', { name: 'Cancel' }).click()
    await expect(merge).toBeHidden()
    await textOf(second).locator('p').last().click()
    await second.keyboard.press('Control+End')
    await second.keyboard.type(' More.')
    await second.waitForTimeout(1200)
    await expect(second.getByText('Unsaved changes found').first()).toBeVisible()
    expect(await second.evaluate(() => Object.values(localStorage).filter(value => value.includes('Text. First.')).length)).toBe(1)
  })

  test('a file the other one renamed is followed', async ({ page, editor, colleague }) => {
    await editor.open('Text.')
    await colleague.goto(ADDRESS)
    await expect(notice(colleague, 'writer is editing this right now')).toBeVisible()
    await editor.button('Post details').click()
    await page.getByLabel('Date').fill('2026-01-05')
    await editor.button('Update').click()
    await editor.committed(1)
    await report(colleague)
    await notice(colleague, 'Nobody else is editing this any more').getByRole('button', { name: 'Edit', exact: true }).click()
    // Under its new name it is still being edited.
    await expect(notice(colleague, 'writer is editing this right now')).toBeVisible()
    await expect(colleague).toHaveURL(/\/post\/2026-01-05-a-post$/)
    await colleague.reload()
    await expect(textOf(colleague)).toHaveText('Text.')
  })

  test('losing the post during the question about both texts leaves a way on', async ({ page, editor, colleague, github }) => {
    await editor.open('Text.')
    await editor.typeAtEnd(' Mine.')
    github.commit('Somebody else', { [POST]: postFile('Text. Theirs.') })
    await editor.button('Update').click()
    const merge = notice(page, 'Both versions changed the same places')
    await expect(merge).toBeVisible({ timeout: 25_000 })
    await colleague.goto(ADDRESS)
    await colleague.getByRole('button', { name: 'Take over' }).click()
    await report(page)
    await merge.getByRole('radio', { name: 'My version' }).click()
    await merge.getByRole('button', { name: 'Apply' }).click()
    await notice(page, 'colleague has taken over').getByRole('button', { name: 'Take over' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await editor.button('Update').click()
    await editor.committed(2)
    expect(editor.file()).toBe(postFile('Text. Mine.'))
  })

  test('a second copy of the same version does not replace the first', async ({ page, editor }) => {
    await editor.open('Text.')
    await editor.typeAtEnd(' First.')
    await editor.kept('Text. First.')
    await page.evaluate(() => {
      const key = Object.keys(localStorage).find(name => localStorage.getItem(name).includes('Text. First.'))
      localStorage.setItem(key + '@another', localStorage.getItem(key).replace('First.', 'Second.'))
    })
    page.on('dialog', dialog => dialog.accept())
    await page.reload()
    const restore = page.getByRole('button', { name: 'Restore', exact: true })
    await restore.click()
    await expect(editor.text).toContainText(/First|Second/)
    // The first notice fades away while the next one comes.
    await expect(restore).toHaveCount(1)
    await restore.click()
    const merge = notice(page, 'Both versions changed the same places')
    await expect(merge).toContainText('First.')
    await expect(merge).toContainText('Second.')
    await expect(merge.getByRole('radio', { name: 'Restored copy' })).toBeVisible()
  })

  test('a copy finds its post again after a rename', async ({ page, editor, github }) => {
    await editor.open('Text.')
    await editor.typeAtEnd(' Unsaved.')
    await editor.kept('Text. Unsaved.')
    page.on('dialog', dialog => dialog.accept())
    await page.goto('/pages')
    github.commit('Renamed', { [POST]: null, [POST.replace('-a-post', '-other')]: postFile('Text.') })
    // The old address leads to the new one.
    await page.goto(ADDRESS)
    await expect(page).toHaveURL(/\/post\/2026-01-02-other$/, { timeout: 15_000 })
    await page.getByRole('button', { name: 'Restore', exact: true }).click()
    await expect(editor.text).toHaveText('Text. Unsaved.')
    await expect(page).toHaveURL(/2026-01-02-other$/)
  })

  test('a copy of a deleted post is offered with the next new one', async ({ page, editor, github }) => {
    await editor.open('Text.')
    await editor.typeAtEnd(' Unsaved.')
    await editor.kept('Text. Unsaved.')
    page.on('dialog', dialog => dialog.accept())
    await page.goto('/pages')
    github.commit('Deleted', { [POST]: null })
    await page.goto(ADDRESS)
    await expect(page.getByText('Post not found').first()).toBeVisible({ timeout: 15_000 })
    await expect.poll(() => page.evaluate(() => Object.keys(localStorage).some(key => key.includes(':new@')))).toBe(true)
    await page.goto('/post/new')
    await page.getByRole('button', { name: 'Restore', exact: true }).click()
    await expect(editor.text).toHaveText('Text. Unsaved.')
  })

  test('a deleted page can be saved anew under its own slug', async ({ page, github }) => {
    const file = 'content/pages/about.md'
    github.commit('Page', { [file]: '---\ntitle: About\n---\n\nText.\n' })
    await page.goto('/page/about')
    await textOf(page).locator('p').last().click()
    await page.keyboard.press('Control+End')
    await page.keyboard.type(' Mine.')
    github.commit('Deleted', { [file]: null })
    await page.keyboard.press('Control+s')
    await expect(page.getByText('This no longer exists', { exact: true }).first()).toBeVisible({ timeout: 25_000 })
    await page.getByRole('button', { name: 'Save draft' }).click()
    await expect.poll(() => github.text(file) ?? '').toContain('Text. Mine.')
  })

  test('a page is held as well', async ({ page, colleague, github }) => {
    github.commit('Page', { 'content/pages/about.md': '---\ntitle: About\n---\n\nText.\n' })
    await page.goto('/page/about')
    await expect(textOf(page)).toHaveText('Text.')
    await colleague.goto('/page/about')
    await expect(notice(colleague, 'writer is editing this right now')).toBeVisible()
  })

  test('without an answer about others everyone can write', async ({ page, editor }) => {
    await page.route('**/api/editing', route => route.fulfill({ status: 500, body: '' }))
    await editor.open('Text.')
    await editor.typeAtEnd(' More.')
    await page.keyboard.press('Control+s')
    await editor.committed(1)
  })

  test('once the first one is done, the second one goes on', async ({ page, editor, colleague }) => {
    await editor.open('Text.')
    await colleague.goto(ADDRESS)
    await expect(notice(colleague, 'writer is editing this right now')).toBeVisible()
    await page.getByRole('navigation', { name: 'Administration menu' }).getByRole('link', { name: 'Posts', exact: true }).click()
    await expect(page).not.toHaveURL(/\/post\//)
    await expect(async () => {
      await report(colleague)
      await expect(notice(colleague, 'Nobody else is editing this any more')).toBeVisible({ timeout: 500 })
    }).toPass()
    await colleague.getByRole('button', { name: 'Edit', exact: true }).last().click()
    await expect(colleague.getByRole('dialog')).toHaveCount(0)
    await textOf(colleague).locator('p').last().click()
    await colleague.keyboard.press('Control+End')
    await colleague.keyboard.type(' Mine.')
    await expect(textOf(colleague)).toHaveText('Text. Mine.')
  })

  test('another window of the same account is named as such', async ({ context, editor }) => {
    await editor.open('Text.')
    const second = await context.newPage()
    await second.goto(ADDRESS)
    await expect(notice(second, 'You have this open in another window')).toBeVisible()
  })

  test('a reload does not lock anybody out', async ({ page, editor }) => {
    await editor.open('Text.')
    const answer = page.waitForResponse('**/api/editing')
    await page.reload()
    await answer
    await editor.typeAtEnd(' More.')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(editor.text).toHaveText('Text. More.')
  })
})

test.describe('saved by somebody else in the meantime', () => {
  const merged = page => page.getByText('Both versions are joined', { exact: true }).first()

  test('changes in different places are joined, and saved only when asked for', async ({ page, editor, github }) => {
    await editor.open('One.\n\nTwo.')
    await editor.typeAtEnd(' Mine.')
    github.commit('Somebody else', { [POST]: postFile('One, theirs.\n\nTwo.', { tags: '[new]' }) })
    await editor.button('Update').click()
    await expect(merged(page)).toBeVisible({ timeout: 25_000 })
    await expect(editor.text.locator('p')).toHaveText(['One, theirs.', 'Two. Mine.'])
    await expect(editor.unsaved).toBeVisible()
    expect(github.log()).toHaveLength(1)
    await editor.button('Update').click()
    await editor.committed(2)
    expect(editor.file()).toBe(postFile('One, theirs.\n\nTwo. Mine.', { tags: '[new]' }))
  })

  test('where both changed the same place, the writer decides', async ({ page, editor, github }) => {
    await editor.open('Text.')
    await editor.typeAtEnd(' Mine.')
    github.commit('Somebody else', { [POST]: postFile('Text. Theirs.') })
    await editor.button('Update').click()
    const dialog = notice(page, 'Both versions changed the same places')
    await expect(dialog).toBeVisible({ timeout: 25_000 })

    // Without a decision everything stays as it was.
    await expect(dialog.getByRole('button', { name: 'Apply' })).toBeDisabled()
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(editor.text).toHaveText('Text. Mine.')
    await expect(editor.unsaved).toBeVisible()
    expect(editor.file()).toBe(postFile('Text. Theirs.'))

    await editor.button('Update').click()
    await expect(dialog).toBeVisible({ timeout: 25_000 })
    await dialog.getByRole('radio', { name: 'Both' }).click()
    await dialog.getByRole('button', { name: 'Apply' }).click()
    await expect(editor.text.locator('p')).toHaveText(['Text. Theirs.', 'Text. Mine.'])
    await editor.button('Update').click()
    await editor.committed(2)
    expect(editor.file()).toBe(postFile('Text. Theirs.\n\nText. Mine.'))
  })

  test('a file that moves to another date takes the other text along', async ({ page, editor, github }) => {
    await editor.open('Text.')
    await editor.button('Post details').click()
    await page.getByLabel('Date').fill('2026-01-05')
    github.commit('Somebody else', { [POST]: postFile('Text. Theirs.') })
    await editor.button('Update').click()
    await expect(merged(page)).toBeVisible({ timeout: 25_000 })
    await editor.button('Update').click()
    await editor.committed(2)
    expect(github.text(POST)).toBeUndefined()
    expect(github.text('content/posts/2026-01-05-a-post.md')).toBe(postFile('Text. Theirs.', { date: '"2026-01-05"' }))
  })

  test('a file that is gone is not brought back by itself', async ({ page, editor, github }) => {
    await editor.open('Text.')
    await editor.typeAtEnd(' Mine.')
    github.commit('Somebody else', { [POST]: null })
    await editor.button('Update').click()
    await expect(page.getByText('This no longer exists', { exact: true }).first()).toBeVisible({ timeout: 25_000 })
    expect(editor.file()).toBeUndefined()
    await expect(editor.text).toHaveText('Text. Mine.')
    await editor.button('Save draft').click()
    await editor.committed(2)
    expect(editor.file()).toContain('draft: true')
    expect(editor.file()).toContain('Text. Mine.')
  })

  test('publishing does not publish what nobody has seen', async ({ page, editor, github }) => {
    await editor.open('Text.', { draft: 'true' })
    const theirs = postFile('Text. Theirs.', { draft: 'true' })
    github.commit('Somebody else', { [POST]: theirs })
    await editor.button('Publish').click()
    await expect(page.getByText('Nothing saved: there is a newer version', { exact: true }).first()).toBeVisible({ timeout: 25_000 })
    await expect(editor.text).toHaveText('Text. Theirs.')
    expect(editor.file()).toBe(theirs)
  })

  test('an older copy in the browser is joined with the newer version', async ({ page, editor, github }) => {
    await editor.open('One.\n\nTwo.')
    await editor.typeAtEnd(' Unsaved.')
    await editor.kept('Two. Unsaved.')
    github.commit('Somebody else', { [POST]: postFile('One, theirs.\n\nTwo.') })
    page.once('dialog', dialog => dialog.accept())
    await page.reload()
    await editor.button('Restore').click()
    await expect(editor.text.locator('p')).toHaveText(['One, theirs.', 'Two. Unsaved.'])
    await expect(editor.unsaved).toBeVisible()
  })
})
