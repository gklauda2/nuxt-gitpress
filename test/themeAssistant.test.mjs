import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { shortSettings, shortStylesheet, stylesheetsOfPage, wordpressTheme } from '../layers/editor/shared/utils/themeSource.ts'
import { repairMessage, restartMessage, themePrompt, wishMessage } from '../layers/editor/shared/utils/themeMessage.ts'
import { THEME_PARTS } from '../theme-format.mjs'

const asset = name => readFileSync(new URL(`../layers/editor/assets/${name}`, import.meta.url), 'utf8')
const template = asset('theme-prompt.md')
const example = asset('theme-example.json')

test('a theme of the directory is taken over only with names that can be used in an address', () => {
  const entry = { slug: 'twentytwelve', name: 'Twenty &#8211; &amp;', version: '4.9', screenshot_url: '//ts.w.org/wp-content/themes/twentytwelve/screenshot.png?ver=4.9', active_installs: 5 }
  assert.deepEqual(wordpressTheme(entry), { slug: 'twentytwelve', name: 'Twenty – &', version: '4.9', picture: 'screenshot.png', installs: 5 })
  for (const change of [{ slug: '../x' }, { slug: undefined }, { version: '1/../2' }, { version: 3 }]) assert.equal(wordpressTheme({ ...entry, ...change }), undefined)
  for (const picture of [undefined, '//x/evil.svg', '//x/screenshot.png/..']) assert.equal(wordpressTheme({ ...entry, screenshot_url: picture })?.picture, '')
  assert.equal(wordpressTheme(null), undefined)
})

test('a stylesheet loses what says nothing about the look and ends with a whole rule', () => {
  const css = '/* Theme Name: X */\n@font-face { font-family: a; src: url(x) }\nbody {\n  color: red;\n  background: url("data:image/png;base64,AA)A=");\n}\na { color: blue }'
  assert.equal(shortStylesheet(css), 'body{color: red;background: url();}\na{color: blue}')
  const long = shortStylesheet('a { color: red }\n'.repeat(100), 200)
  assert.ok(long.length <= 200 && long.endsWith('}'))
  assert.equal(shortStylesheet('/* never closed'), '')
})

test('of a theme.json only the look counts', () => {
  const short = shortSettings(JSON.stringify({ version: 3, settings: { color: { palette: [] }, appearanceTools: true }, styles: { spacing: {} }, templateParts: [1] }))
  assert.deepEqual(JSON.parse(short), { settings: { color: { palette: [] } }, styles: { spacing: {} } })
  for (const text of ['', '{', '{}', 'null']) assert.equal(shortSettings(text), '')
})

test('only stylesheets of the theme itself are read from the page of its preview', () => {
  const link = href => `<link rel='stylesheet' id='x' href='${href}' media='all' />`
  const own = 'https://wp-themes.com/wp-content/themes/astra/main.css?ver=1&#038;x=2'
  const html = [own, 'https://fonts.googleapis.com/css', 'https://evil.example/themes/astra/x.css', 'http://wp-themes.com/themes/astra/x.css', 'https://wp-themes.com/wp-content/plugins/x.css', 'https://wp-themes.com/wp-content/themes/astra/rtl.css'].map(link).join('')
  assert.deepEqual(stylesheetsOfPage(html, 'astra'), ['https://wp-themes.com/wp-content/themes/astra/main.css?ver=1&x=2'])
})

test('the prompt is complete, whatever is known of the theme', () => {
  const source = { version: '1', stylesheet: 'a{content: "$& $1 {{NAME}}"}', settings: '' }
  const full = themePrompt(template, example, { name: 'My *Theme*', source, address: 'https://example.org/' }, 'German')
  assert.match(full, /My\s+Theme/)
  assert.ok(full.includes(source.stylesheet))
  assert.ok(full.includes('in German.'))
  assert.ok(full.includes('https://example.org/'))
  assert.ok(full.includes(example.trim()))

  const bare = themePrompt(template, example, { name: 'X' }, 'English')
  assert.match(bare, /You have not got its stylesheet/)
  assert.doesNotMatch(bare, /\{\{|undefined/)
})

test('the prompt explains every part a theme has', () => {
  for (const [part, keys] of Object.entries(THEME_PARTS)) {
    assert.ok(template.includes(part), part)
    for (const key of keys) assert.ok(new RegExp(`\`(?:${part}\\.)?${key}\`|\`${part}\\.\\*\`|"${key}"`).test(template), `${part}.${key}`)
  }
})

test('the messages say what is wrong and ask for the whole theme', () => {
  const problems = Array.from({ length: 50 }, (_, index) => ({ kind: 'class', stop: false, text: `problem ${index}` }))
  const repair = repairMessage(problems)
  assert.match(repair, /- problem 39\n- and 10 more/)
  assert.match(repair, /complete JSON/)

  const wish = wishMessage(' Menu on the right ', [], 'Window 1100 px wide.')
  assert.match(wish, /\n\nMenu on the right\n\n/)
  assert.doesNotMatch(wish, /The program/)
  assert.doesNotMatch(wishMessage('', [], ''), /not right yet|Measured/)
  assert.match(restartMessage('PROMPT', '{"a":1}\n', wish), /^PROMPT\n[\s\S]*```json\n\{"a":1\}\n```\n\nI have looked/)
})

test('a broken stylesheet does not keep the server busy', () => {
  const start = performance.now()
  for (const part of ['url(data:', 'url(" data:', '@font-face{', '/*', 'url(      ']) shortStylesheet(part.repeat(60_000))
  stylesheetsOfPage('<link '.repeat(60_000), 'x')
  assert.ok(performance.now() - start < 2000)
})
