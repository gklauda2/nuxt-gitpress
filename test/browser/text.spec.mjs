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
    await expect(editor.source).toHaveValue(body)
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
  await expect(editor.source).toHaveValue(`${EVERYTHING} One.`)
  await editor.source.press('Control+End')
  await editor.source.pressSequentially(' Two.')
  await editor.button('Visual').click()
  await editor.typeAtEnd(' Three.')
  await editor.button('Update').click()
  await editor.committed(1)
  expect(editor.file()).toBe(postFile(`${EVERYTHING} One. Two. Three.`))
})
