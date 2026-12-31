// The toolbar and the images: what a click leaves behind in the file.
import sharp from 'sharp'
import { expect, postFile, test } from './fixtures.mjs'

/** Selects the last word of the text, as a double click does. */
async function selectLastWord(page) {
  await page.keyboard.press('Control+End')
  await page.keyboard.press('Control+Shift+ArrowLeft')
}

for (const [button, before, after] of [
  ['Bold', 'Some words', 'Some **words**'],
  ['Italic', 'Some words', 'Some *words*'],
  ['Strikethrough', 'Some words', 'Some ~~words~~'],
  ['Heading', 'Some words', '## Some words'],
  ['Subheading', 'Some words', '### Some words'],
  ['Bulleted list', 'Some words', '- Some words'],
  ['Numbered list', 'Some words', '1. Some words'],
  ['Quote', 'Some words', '> Some words']
]) {
  test(`${button} does what it says, and undo takes it back`, async ({ page, editor }) => {
    await editor.open(before)
    await editor.text.click()
    await selectLastWord(page)
    await editor.tool(button).first().click()
    await page.keyboard.press('Control+s')
    await editor.committed(1)
    expect(editor.file()).toBe(postFile(after))
    await editor.tool('Undo').click()
    await page.keyboard.press('Control+s')
    await editor.committed(2)
    expect(editor.file()).toBe(postFile(before))
  })
}

test('a link is set on the selected word', async ({ page, editor }) => {
  await editor.open('Some words')
  await editor.text.click()
  await selectLastWord(page)
  await editor.tool('Link').first().click()
  await page.getByRole('textbox', { name: 'Address of the link' }).fill('https://example.org/x')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Control+s')
  await editor.committed(1)
  expect(editor.file()).toBe(postFile('Some [words](https://example.org/x)'))
})

test('a table is inserted, filled and gets a row', async ({ page, editor }) => {
  await editor.open('Before')
  await editor.typeAtEnd('')
  await editor.tool('Insert table').click()
  // The cursor returns to the text a moment after the click.
  await expect(editor.text).toBeFocused()
  for (const word of ['A', 'B', '1', '2', '3', '4']) {
    await page.keyboard.type(word)
    if (word !== '4') await page.keyboard.press('Tab')
  }
  await editor.tool('Edit table').click()
  await page.getByRole('menuitem', { name: 'Insert row below' }).click()
  await expect(editor.text.locator('tr')).toHaveCount(4)
  await page.keyboard.press('Control+s')
  await editor.committed(1)
  const rows = editor.file().split('\n').filter(line => line.startsWith('|')).map(line => line.replace(/\s+/g, ''))
  expect(rows).toEqual(['|A|B|', expect.stringMatching(/^\|-+\|-+\|$/), '|1|2|', '|3|4|', '|||'])
  expect(editor.file()).toContain('\n\nBefore\n\n|')
})

test('the excerpt boundary is set between two paragraphs', async ({ page, editor }) => {
  await editor.open('One\n\nTwo')
  await editor.text.locator('p').first().click()
  await page.keyboard.press('End')
  await editor.tool('Excerpt boundary: the home page shows the post up to here').click()
  await page.keyboard.press('Control+s')
  await editor.committed(1)
  expect(editor.file()).toBe(postFile('One\n\n<!--more-->\n\nTwo'))
})

test('a picture is uploaded with its smaller versions and put into the text', async ({ page, editor, github }) => {
  await editor.open('Before')
  await editor.typeAtEnd('')
  await editor.tool('Image from the media library').click()
  const library = page.getByRole('dialog', { name: 'Choose an image' })
  const picture = await sharp({ create: { width: 1200, height: 800, channels: 3, background: '#3377aa' } }).png().toBuffer()
  await library.locator('input[type=file]').setInputFiles({ name: 'My Photo.png', mimeType: 'image/png', buffer: picture })
  // Converting takes its time; the upload is one commit of its own.
  await expect.poll(() => github.log().length, { timeout: process.env.CI ? 60_000 : 20_000 }).toBe(1)
  await library.getByRole('button', { name: 'Use', exact: true }).click()
  const question = page.getByRole('dialog', { name: 'Describe the image' })
  await question.getByLabel('Description').fill('A blue [square]')
  await question.getByRole('button', { name: 'Insert image' }).click()
  await page.keyboard.press('Control+s')
  await editor.committed(2)

  const { files } = github.log()[0]
  const path = files.find(file => /\/my-photo\.avif$/.test(file))
  expect(path).toMatch(/^public\/uploads\/\d{4}\/\d{2}\/my-photo\.avif$/)
  expect(files).toEqual(expect.arrayContaining([path, path.replace('.avif', '.480.avif'), path.replace('.avif', '.960.avif')]))
  expect(await sharp(github.bytes(path)).metadata()).toMatchObject({ format: 'heif', width: 1200, height: 800 })
  expect(editor.file()).toBe(postFile(`Before![A blue \\[square\\]](${path.slice('public'.length)})`))
})
