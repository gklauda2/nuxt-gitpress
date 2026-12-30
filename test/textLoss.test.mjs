import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createJiti } from 'jiti'

const jiti = createJiti(import.meta.url)
const { showsMore, textLoss } = await jiti.import('../layers/editor/shared/utils/textLoss.ts')
const { imageParagraph, paragraphLines } = await jiti.import('../layers/editor/app/tiptap-extensions/paragraph.ts')
const { plainHeading } = await jiti.import('../layers/editor/app/tiptap-extensions/heading.ts')
const { linkedImage, mediaImage } = await jiti.import('../layers/editor/app/tiptap-extensions/mediaImage.ts')
const { lineEnd } = await jiti.import('../layers/editor/app/tiptap-extensions/lineEnd.ts')
const { numericOrderedList } = await jiti.import('../layers/editor/app/tiptap-extensions/orderedList.ts')
const { tableExtensions } = await jiti.import('../layers/editor/app/tiptap-extensions/table.ts')
const { MarkdownManager } = await jiti.import('@tiptap/markdown')
const { default: StarterKit } = await jiti.import('@tiptap/starter-kit')

const manager = new MarkdownManager({
  extensions: [StarterKit.configure({ heading: false, orderedList: false, paragraph: false }), numericOrderedList, imageParagraph, plainHeading, lineEnd, ...tableExtensions, mediaImage, linkedImage]
})
const again = text => manager.serialize(manager.parse(text))

const el = (tag, children = [], props = {}) => ({ type: 'element', tag, props, children })
const say = value => ({ type: 'text', value })
const root = (...children) => ({ type: 'root', children })

test('the same content in another notation is no loss', () => {
  assert.equal(textLoss(root(el('p', [el('strong', [say('one two')])])), root(el('strong', [say('one ')]), el('strong', [say('two')]))), undefined)
  assert.equal(textLoss(root(el('h2', [say('A')], { id: 'a' })), root(el('h2', [say('A')], { id: 'b' }))), undefined)
})

test('a missing word, link, image, line break or format is a loss', () => {
  const before = root(el('p', [el('a', [el('img', [], { src: '/a.avif', alt: 'A' })], { href: '/x' }), say('text'), el('br'), el('em', [say('more')])]))
  assert.equal(textLoss(before, before), undefined)
  assert.ok(textLoss(before, root(el('p', [el('img', [], { src: '/a.avif', alt: 'A' }), say('text'), el('br'), el('em', [say('more')])]))))
  assert.ok(textLoss(before, root(el('p', [el('a', [], { href: '/x' }), say('text'), el('br'), el('em', [say('more')])]))))
  const image = el('img', [], { src: '/a.avif' })
  assert.ok(textLoss(root(el('a', [image, say('A')], { href: '/x' })), root(image, el('a', [say('A')], { href: '/x' }))))
  assert.ok(textLoss(root(say('a b')), root(say('a'))))
  assert.ok(textLoss(root(say('a'), el('br'), say('b')), root(say('a'), say('b'))))
  assert.ok(textLoss(root(el('em', [say('a')])), root(say('a'))))
})

test('the editor writes back what it read', () => {
  for (const text of [
    '| Name | Place |\n| ---- | ----- |\n| Ada  | Paris |',
    '| A                       | B   |\n| ----------------------- | :---: |\n| [![x](/a.avif)](/z) *c* | d   |',
    'Before\n\n| A   |\n| --- |\n| b   |\n\nAfter',
    '[![Alt](/a.avif "Title")](https://example.org "Link")',
    '![Alt](/a.avif "Title"){width=300}',
    '![Alt](/a.avif){align=center} text',
    '![Alt](/a.avif){width=300 .rounded}',
    '![Alt](/a.avif){width="50%"}',
    '![Alt \\[1970\\]](/a(1).avif){width=300}',
    '[![Alt](/a.avif){width=300 align=left}](https://example.org)',
    'Text [![Alt](/a.avif){width=300}](https://example.org) and ![B](/b.avif){width=20} on',
    'Text ![only](/n.avif) and [![B](/b.avif)](/there) on',
    'Press:\\\n\\- One\\\n\\- Two\\\n1\\. Three\\\n\\\nEnd',
    'Text\\\n(1) source\\\n(2) other',
    'On 23. May',
    '23\\. May',
    'e.g. this'
  ]) assert.equal(again(text), text)
})

test('the end of a line inside a paragraph is a space', () => {
  assert.equal(again('one\ntwo *three\nfour*'), 'one two *three four*')
  assert.equal(again('- one\n  two'), '- one two')
  assert.equal(again('**a\nb** \nc  \nd\\\ne'), '**a b** c\\\nd\\\ne')
  assert.equal(again('`a\nb` [x\ny](/z)'), '`a b` [x y](/z)')
  assert.equal(again('::note\nHello\n::'), '\\::note Hello ::')
})

test('a bare address at the end of a line does not swallow the line break', () => {
  assert.equal(paragraphLines('see https://example.org/  \nnext'), 'see https://example.org/  \nnext')
  assert.equal(paragraphLines('[x](https://example.org/)  \nnext'), '[x](https://example.org/)\\\nnext')
})

test('a width set on an image joins what its braces say already', () => {
  const widen = (text) => {
    const doc = manager.parse(text)
    doc.content[0].content[0].attrs.width = 250
    return manager.serialize(doc)
  }
  assert.equal(widen('![a](/a.jpg){.rounded}'), '![a](/a.jpg){width=250 .rounded}')
  assert.equal(widen('![a](/a.jpg){height=200 width=300}'), '![a](/a.jpg){width=250 height=200}')
  assert.equal(widen('![a](/a.jpg){width="50%" .x}'), '![a](/a.jpg){width=250 .x}')
  assert.equal(widen('![C:\\\\](/a.jpg)'), '![C:\\\\](/a.jpg){width=250}')
  assert.equal(widen('![Foto [1970]](/a.jpg){width=300}'), '![Foto \\[1970\\]](/a.jpg){width=250}')
})

test('a colon before a word does not make a component of it', () => {
  assert.equal(again('Toll \\:D und (\\:b)'), 'Toll \\:D und (\\:b)')
  assert.equal(manager.serialize({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'um 10:15 a:b :P' }] }] }), 'um 10:15 a:b \\:P')
  assert.equal(manager.serialize({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '::note' }] }] }), '\\::note')
  assert.equal(again('## Toll \\:D :smile:'), '## Toll \\:D :smile:')
  assert.equal(again('`a :b` c'), '`a :b` c')
})

test('a blank line written as a space stays', () => {
  assert.equal(again('a\n\n&nbsp;\n\nb'), 'a\n\n&nbsp;\n\nb')
})

test('brackets in the description of an image are no loss', () => {
  assert.equal(textLoss(root(el('img', [], { src: '/a', alt: 'Foto 1970' })), root(el('img', [], { src: '/a', alt: 'Foto [1970]' }))), undefined)
})

test('letters only the editor shows are those of a component', () => {
  const site = el('root', [el('note', [el('p', [say('Hello')])])])
  assert.equal(showsMore(site, '::noteHello::'), true)
  assert.equal(showsMore(site, ' Hello\n'), false)
  assert.equal(showsMore(root(say('Hello 😄 (x)')), 'Hello :smile: (x)'), false)
  assert.equal(showsMore(root(say('Und euch')), 'Und :haltet: euch'), true)
})
