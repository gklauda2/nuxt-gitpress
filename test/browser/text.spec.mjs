// The one thing the editor must never do: change or lose what somebody wrote.
import { expect, POST, postFile, test } from './fixtures.mjs'

// Everything the visual editor knows, in the notation it writes itself.
const EVERYTHING = `First paragraph with **bold**, *italic*, ~~struck~~, \`code\` and a [link](https://example.org/a?b=1&c=2).

## Heading

- one
- two

1. first
2. second

> A quote

| Name | Place |
| ---- | ----- |
| Ada  | Paris |

![A photo](/uploads/2026/01/photo.avif "Caption"){width=300 align=left}

[![Linked](/uploads/2026/01/photo.avif)](https://example.org)

<!--more-->

\`\`\`js
const a = 1
\`\`\`

---

A line\\
and the next.

The last paragraph.`

test('one more word changes that word and nothing else in the file', async ({ editor, github }) => {
  // A field of the head the administration does not know, and a remark, stay as well.
  const head = { 'mood': 'cheerful # as always' }
  await editor.open(EVERYTHING, head)
  await editor.typeAtEnd(' Indeed.')
  await expect(editor.unsaved).toBeVisible()
  await editor.button('Update').click()
  await editor.committed(1)
  expect(editor.file()).toBe(postFile(`${EVERYTHING} Indeed.`, head))
  expect(github.log()[0].files).toEqual([POST])
})

// After a list, a table or code at the end the editor adds an empty paragraph by itself.
for (const [name, body] of Object.entries({
  'a text with everything': EVERYTHING,
  'a text that ends in a list': 'Shopping:\n\n- bread\n- milk',
  'a text that ends in a table': '| A | B |\n| --- | --- |\n| 1 | 2 |',
  'a text that ends in code': 'Look:\n\n```\ncode\n```',
  'a text in another notation': '* one\n* two\n\n__bold__ and _italic_\n\nHeading\n-------\n\nEnd'
})) {
  test(`${name} is not unsaved for being looked at`, async ({ page, editor, github }) => {
    await editor.open(body)
    await expect(editor.text).toBeVisible()
    // Past the moment at which a copy of unsaved work would be kept.
    await page.waitForTimeout(1200)
    await expect(editor.unsaved).toBeHidden()
    await expect(editor.button('Update')).toBeDisabled()
    // A click into the text is no change either.
    await editor.text.click()
    await page.waitForTimeout(300)
    await expect(editor.unsaved).toBeHidden()
    expect(github.log()).toEqual([])
    expect(editor.file()).toBe(postFile(body))
  })
}

for (const [name, body] of Object.entries({
  'HTML': 'Before\n\n<details><summary>More</summary>Hidden words</details>\n\nAfter',
  'a component': 'Before\n\n::note\nMind the gap\n::\n\nAfter',
  'a footnote': 'A claim.[^1]\n\n[^1]: The source.',
  // Here the editor writes something of its own accord while it opens.
  'HTML before a list': '<details><summary>More</summary>Hidden words</details>\n\n- one\n- two',
  'a component before a table': '::note\nMind the gap\n::\n\n| A | B |\n| --- | --- |\n| 1 | 2 |'
})) {
  test(`a text with ${name} opens as source and keeps it`, async ({ editor }) => {
    await editor.open(body)
    await editor.reads(body)
    await expect(editor.text).toHaveCount(0)
    await expect(editor.unsaved).toBeHidden()
    await editor.source.press('Control+End')
    await editor.source.pressSequentially(' More.')
    await editor.button('Update').click()
    await editor.committed(1)
    expect(editor.file()).toBe(postFile(`${body} More.`))
  })
}

test('switching to the source and back keeps the text', async ({ editor }) => {
  await editor.open(EVERYTHING)
  await editor.typeAtEnd(' One.')
  await editor.button('Source').click()
  await editor.reads(`${EVERYTHING} One.`)
  await editor.source.press('Control+End')
  await editor.source.pressSequentially(' Two.')
  await editor.button('Visual').click()
  await editor.typeAtEnd(' Three.')
  await editor.button('Update').click()
  await editor.committed(1)
  expect(editor.file()).toBe(postFile(`${EVERYTHING} One. Two. Three.`))
})

test('the source shows headings, links and components in colour', async ({ editor }) => {
  await editor.open('Words\n\n## A heading\n\nA [link](https://example.org) and ![a](/b.webp){width=300}\n\n::note\nInside\n::')
  await editor.tool('Source').click()
  const colour = words => editor.source.getByText(words, { exact: true }).first().evaluate(node => getComputedStyle(node).color)
  const plain = await colour('Words')
  for (const words of ['A heading', 'https://example.org', '{width=300}', '::note']) expect(await colour(words), words).not.toBe(plain)
  expect(await colour('Inside')).toBe(plain)
})

test('the source finds and replaces words far below', async ({ page, editor }) => {
  const lines = Array.from({ length: 400 }, (_, index) => `Line ${index}.`)
  await editor.open([...lines, 'A <b>needle</b> at the end.'].join('\n\n'))
  await editor.source.click()
  await page.keyboard.press('Control+f')
  await page.keyboard.type('needle')
  await page.keyboard.press('Enter')
  await expect(editor.source.getByText('needle')).toBeInViewport()
  await page.getByRole('textbox', { name: 'Replace with' }).pressSequentially('thread')
  await page.getByRole('button', { name: 'Replace all' }).click()
  await page.keyboard.press('Control+s')
  await editor.committed(1)
  expect(editor.file()).toBe(postFile([...lines, 'A <b>thread</b> at the end.'].join('\n\n')))
})

test('the source replaces with exactly what is written', async ({ page, editor }) => {
  await editor.open('A <b>path</b>, a Path and a \\n.')
  await editor.source.click()
  await page.keyboard.press('Control+f')
  await page.keyboard.type('path')
  await page.getByRole('checkbox', { name: 'Match case' }).check()
  await page.getByRole('textbox', { name: 'Replace with' }).pressSequentially('C:\\new\\table')
  await page.getByRole('button', { name: 'Replace all' }).click()
  await editor.reads('A <b>C:\\new\\table</b>, a Path and a \\n.')
})

test('keys of the source take nothing away', async ({ page, editor }) => {
  await editor.open('<b>one</b>  two\n\n- a\n  - b\n    - c')
  await editor.source.click()
  await page.keyboard.press('Control+a')
  for (const key of ['Control+Alt+\\', 'Alt+ArrowDown', 'Control+Shift+k']) await page.keyboard.press(key)
  await editor.reads('<b>one</b>  two\n\n- a\n  - b\n    - c')
  await page.keyboard.press('Control+Home')
  for (let step = 0; step < 10; step++) await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await editor.reads('<b>one</b>\n  two\n\n- a\n  - b\n    - c')
  // One space at a time, in front of the text of a line too.
  await page.keyboard.press('Control+End')
  for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Backspace')
  await editor.reads('<b>one</b>\n  two\n\n- a\n  - b\n   - c')
})
