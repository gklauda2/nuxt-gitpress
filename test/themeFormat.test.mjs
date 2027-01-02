import { transform } from 'lightningcss'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { __unstable__loadDesignSystem as loadDesignSystem, compile } from 'tailwindcss'
import { themeOf } from '../index.mjs'
import { themeTitle } from '../theme-choice.mjs'
import { checkTheme, classesOfTheme, readAnswer, serializeTheme, themeConfig, themeStylesheet, unknownClasses, webFonts } from '../theme-format.mjs'

const raw = readFileSync(new URL('../layers/editor/assets/theme-example.json', import.meta.url), 'utf8')
const example = () => JSON.parse(raw)
const kinds = value => checkTheme(value).problems.map(problem => problem.kind)

const need = createRequire(import.meta.url)
const stylesheets = { 'tailwindcss': need.resolve('tailwindcss/index.css') }
const options = {
  base: '/',
  // Nuxt UI is left out: here only the classes of Tailwind count.
  loadStylesheet: async id => ({ path: id, base: '/', content: stylesheets[id] ? readFileSync(stylesheets[id], 'utf8') : '' })
}

test('the example passes the check, and every class in it exists', async () => {
  const { theme, problems } = checkTheme(example())
  assert.deepEqual(problems, [])
  const system = await loadDesignSystem(themeStylesheet(theme), options)
  assert.deepEqual(unknownClasses(theme, names => system.candidatesToCss(names)), [])
})

test('the example is the look of the theme Hiero', () => {
  const { theme } = checkTheme(example())
  const config = readFileSync(new URL('../themes/hiero/app/app.config.ts', import.meta.url), 'utf8')
  for (const part of ['banner', 'bannerImage']) assert.ok(config.includes(theme.ui[part]), part)
  for (const key of ['titleLink', 'image', 'footer']) assert.ok(config.includes(theme.ui.post[key]), key)
})

test('a theme is found in whatever surrounds it', () => {
  const json = JSON.stringify(example(), null, 1)
  for (const text of [json, `\uFEFF${json}`, `Sure!\n\`\`\`json\n${json}\n\`\`\`\nEnjoy {it}.`, `\`\`\`\r\n${json}\r\n\`\`\``, `Here: ${json} Done.`]) {
    assert.equal(readAnswer(text)?.title, example().title)
  }
  // A part that is quoted first is not the answer.
  assert.equal(readAnswer(`\`\`\`json\n{"menuSide":"left"}\n\`\`\`\nAnd all of it:\n\`\`\`json\n${json}\n\`\`\``)?.title, example().title)
  for (const text of ['', undefined, 'no theme', json.slice(0, -20), '[1]', '"x"']) assert.equal(readAnswer(text), undefined)
})

test('nothing readable is one problem, and there is no theme', () => {
  for (const value of [undefined, null, [], 'x', 1]) {
    const { theme, problems } = checkTheme(value)
    assert.equal(theme, undefined)
    assert.deepEqual(problems.map(({ kind, stop }) => [kind, stop]), [['unreadable', true]])
  }
})

test('objects of any shape do not make the check fail', () => {
  const shapes = [null, [], {}, 'x', 1, { a: null }, [null]]
  for (const key of Object.keys(example())) for (const shape of shapes) checkTheme({ ...example(), [key]: shape })
  for (const part of Object.keys(example().ui)) {
    for (const shape of shapes) checkTheme({ ...example(), ui: { ...example().ui, [part]: shape } })
  }
})

test('what is needed for a picture of the theme stops it, the rest does not', () => {
  const theme = example()
  delete theme.colors.link
  assert.equal(checkTheme(theme).theme, undefined)
  const other = example()
  delete other.ui.pager
  const { theme: made, problems } = checkTheme(other)
  assert.ok(made)
  assert.ok(problems.length && problems.every(({ kind, stop }) => kind === 'missing' && !stop))
})

test('an address or the end of a rule never gets into the stylesheet', () => {
  const bad = [
    theme => { theme.backgrounds.page = 'linear-gradient(red, blue), url(https://example.org/x.png)' },
    theme => { theme.backgrounds.page = 'image-set("x.png" 1x)' },
    theme => { theme.shadows.box = 'none; } body { display: none' },
    theme => { theme.fonts.body = 'x; } @import "https://example.org"; serif' },
    theme => { theme.prose.p = { background: 'url(//example.org/x)' } },
    theme => { theme.prose['p } body'] = { color: 'red' } },
    theme => { theme.prose.p = { 'color: red; } body { display': 'none' } },
    theme => { theme.ui.post.root += ' bg-[url(https://example.org/x)]' },
    theme => { theme.ui.post.root += ' "); @import "x' },
    theme => { theme.ui.post.root += ' bg-[url(\\2f\\2f example.org)]' },
    theme => { theme.colors.page = 'red; } body { display: none' },
    theme => { theme.colors['x: red; } body {'] = '#ffffff' },
    theme => { theme.sizes.frame = '1px; } body {' },
    theme => { theme.sizes.titleLeading = '1; } body {' }
  ]
  for (const change of bad) {
    const theme = example()
    change(theme)
    const { theme: made, problems } = checkTheme(theme)
    assert.ok(problems.length, String(change))
    if (!made) continue
    const text = themeStylesheet(made, [...classesOfTheme(made).keys()]) + JSON.stringify(themeConfig(made))
    assert.doesNotMatch(text, /example\.org|url\(|@import "x|[^-]body \{/, String(change))
  }
})

test('names of the prototype are not colours, parts or values', () => {
  const theme = checkTheme(JSON.parse(raw.replace('"colors": {', '"colors": {"__proto__": "#ffffff", "constructor": "#ffffff",'))).theme
  assert.equal(Object.getPrototypeOf(theme.colors), Object.prototype)
  assert.equal(webFonts(theme).length, 1)
})

test('text that is hard to read is reported', () => {
  const theme = example()
  theme.colors.muted = '#cccccc'
  theme.colors.surface = '#ffffff'
  assert.ok(kinds(theme).includes('contrast'))
})

test('parts readers need may not be hidden', () => {
  const hide = (path, classes) => {
    const theme = example()
    const [part, key] = path.split('.')
    if (key) theme.ui[part][key] += ` ${classes}`
    else theme.ui[part] = classes
    return kinds(theme).includes('hidden')
  }
  assert.ok(hide('page.right', 'hidden'))
  assert.ok(hide('page.right', 'max-md:hidden'))
  assert.ok(hide('header.toggle', 'hidden'))
  assert.ok(hide('banner', 'hidden'))
  assert.ok(hide('bannerImage', 'hidden'))
  assert.ok(!hide('page.right', 'hidden md:block'))
  assert.ok(!hide('header.toggle', 'lg:hidden'))
  assert.ok(!hide('post.date', 'hidden'))
})

test('the classes that do not exist are named with their place', async () => {
  const raw = example()
  raw.ui.post.date = 'text-meta entry-date text-muted bg-bar md:italic'
  const { theme } = checkTheme(raw)
  const system = await loadDesignSystem(themeStylesheet(theme), options)
  const problems = unknownClasses(theme, names => system.candidatesToCss(names))
  assert.deepEqual(problems.map(({ text }) => text), ['ui.post.date: the class "entry-date" does not exist'])
})

test('the text of posts keeps its look, and its links stay recognisable', () => {
  const raw = example()
  raw.ui.article.body = 'mt-4'
  raw.prose.a = { 'color': 'var(--color-link)', 'text-decoration': 'none' }
  const { theme, problems } = checkTheme(raw)
  assert.equal(theme.ui.article.body, 'prose-body mt-4')
  assert.equal(theme.prose.a['text-decoration'], 'underline')
  assert.equal(problems.length, 2)
})

test('a saved theme reads as what it was', () => {
  const { theme } = checkTheme(example())
  const again = checkTheme(readAnswer(serializeTheme(theme)))
  assert.deepEqual(again, { theme, problems: [] })
})

test('its stylesheet compiles, with the own values as classes', async () => {
  const { theme } = checkTheme(example())
  const css = (await compile(themeStylesheet(theme), options)).build([...classesOfTheme(theme).keys()])
  assert.match(css, new RegExp(`--color-link: ${theme.colors.link}`))
  assert.match(css, /\.max-w-frame/)
  assert.match(css, /\.prose-body h2/)
})

test('a page on a dark ground says so to the parts of Nuxt UI', () => {
  const theme = example()
  assert.doesNotMatch(themeStylesheet(checkTheme(theme).theme), /color-scheme: dark/)
  Object.assign(theme.colors, { page: '#111111', surface: '#111111', ink: '#eeeeee', muted: '#cccccc', link: '#99ccff' })
  assert.match(themeStylesheet(checkTheme(theme).theme), /color-scheme: dark/)
})

test('only fonts that have to be fetched are named', () => {
  const { theme } = checkTheme({ ...example(), fonts: { body: '\'Helvetica Neue\', Georgia, serif', heading: '"Open Sans", Arial, sans-serif', weights: [400] } })
  assert.deepEqual(webFonts(theme), ['Open Sans'])
})

test('the wide picture of a post is loaded in a width that suits it', () => {
  const sizes = (image, more = {}) => themeConfig(checkTheme({ ...example(), ...more, ui: { ...example().ui, post: { ...example().ui.post, image } } }).theme).postImageSizes
  assert.equal(sizes('w-thumb').list, '')
  assert.match(sizes('w-full').list, /65vw/)
  assert.match(sizes('w-full', { postTiles: true }).list, /50vw/)
})

test('a theme that is data becomes a layer; one that cannot be used does not', () => {
  const site = mkdtempSync(join(tmpdir(), 'plainpress-theme-'))
  const before = process.env.PLAINPRESS_THEME
  const { warn } = console
  try {
    for (const [name, text] of [['mine', raw], ['broken', '{"title": "x"}']]) {
      mkdirSync(join(site, 'themes', name), { recursive: true })
      writeFileSync(join(site, 'themes', name, 'theme.json'), text)
    }
    process.env.PLAINPRESS_THEME = 'mine'
    const folder = themeOf({ site, fallback: 'usual' })
    assert.equal(folder, join(site, '.data', 'themes', 'mine'))
    assert.match(readFileSync(join(folder, 'app', 'assets', 'css', 'main.css'), 'utf8'), /^@source inline\("prose-body"\);$/m)
    assert.match(readFileSync(join(folder, 'app', 'app.config.ts'), 'utf8'), /"titleLink"/)
    assert.match(readFileSync(join(folder, 'nuxt.config.ts'), 'utf8'), /weights: \[/)

    const said = []
    console.warn = text => said.push(text)
    process.env.PLAINPRESS_THEME = 'broken'
    assert.equal(themeOf({ site, fallback: 'usual' }), 'usual')
    assert.match(said.join('\n'), /colors\.page is missing/)
  }
  finally {
    console.warn = warn
    if (before === undefined) delete process.env.PLAINPRESS_THEME
    else process.env.PLAINPRESS_THEME = before
    rmSync(site, { recursive: true, force: true })
  }
})

test('the title of a theme comes from its file, otherwise from its folder', () => {
  assert.equal(themeTitle('{"title": " My look "}', 'my-look'), 'My look')
  for (const text of ['', '{', '{"title": 1}', 'null']) assert.equal(themeTitle(text, 'my-look'), 'My Look')
})

test('a quote or a bracket left open is found before it reaches the stylesheet', async () => {
  const open = [
    theme => { theme.fonts.body = '"Open Sans, sans-serif' },
    theme => { theme.shadows.box = '0 1px 2px rgba(0,0,0,0.1' },
    theme => { theme.backgrounds.page = 'linear-gradient(red, rgba(0,0,0,0.1)' },
    theme => { theme.prose.p = { margin: '[' } },
    theme => { theme.prose.p = { margin: '(]' } },
    theme => { theme.prose.p = { margin: '0 /* x' } },
    theme => { theme.prose.p = { color: 'theme(colors.nope)' } },
    theme => { theme.prose.p = { color: '--alpha(red)' } },
    theme => { theme.prose.p = { color: '--theme(--nope)' } }
  ]
  for (const change of open) {
    const theme = example()
    change(theme)
    const { theme: made, problems } = checkTheme(theme)
    assert.ok(problems.length, String(change))
    if (made) await compile(themeStylesheet(made), options)
  }
})

test('a class that cannot be used is left out and named, and the others stay', async () => {
  const usual = checkTheme(example()).theme
  const names = [...classesOfTheme(usual).keys()]
  for (const bad of ['font-[\'Open_Sans]', 'content-[\']', '[--x:\']', 'don\'t', 'text-[calc(1rem+2px]', 'bg-[rgba(0,0,0,.5]', 'w-[calc(100%-1rem]', 'p-[theme(nope)]']) {
    const theme = example()
    theme.ui.layout.root += ` ${bad}`
    const { theme: made, problems } = checkTheme(theme)
    assert.deepEqual(problems.map(({ kind }) => kind), ['class'], bad)
    assert.ok(problems[0].text.includes(bad))
    assert.deepEqual([...classesOfTheme(made).keys()], names)
  }
  // As the build hands them over.
  const css = (await compile(themeStylesheet(usual, names.map(name => `@source inline("${name}");`)), options)).build([])
  for (const name of ['max-w-frame', 'text-title', 'bg-page']) assert.ok(css.includes(`.${name} {`), name)
})

test('names every object has are not colours of the theme', () => {
  for (const name of ['constructor', 'toString', 'valueOf']) {
    const theme = example()
    theme.ui.layout.root = `bg-${name} text-ink`
    assert.ok(checkTheme(theme).theme)
  }
})

test('a colour may not take the place of a size', () => {
  for (const name of ['title', 'body', 'meta', 'sm', 'cover']) {
    const theme = example()
    theme.colors[name] = '#123456'
    const { theme: made, problems } = checkTheme(theme)
    assert.ok(!(name in made.colors), name)
    assert.ok(problems.some(({ text }) => text.startsWith(`colors.${name}:`)), name)
  }
})

test('other ways to hide something are found as well', () => {
  const changes = [
    theme => { theme.ui.menu.root += ' !hidden' },
    theme => { theme.ui.article.body += ' [display:none]' },
    theme => { theme.prose.p = { display: 'none' } },
    theme => { theme.prose.p = { opacity: '0' } }
  ]
  for (const change of changes) {
    const theme = example()
    change(theme)
    assert.ok(kinds(theme).includes('hidden'), String(change))
  }
  const theme = example()
  theme.prose.p = { opacity: '0.9' }
  theme.prose.hr = { display: 'none' }
  assert.ok(!kinds(theme).includes('hidden'))
})

test('typographic quotes are read as plain ones', () => {
  assert.equal(readAnswer(raw.replace(/"/g, '\u201D'))?.title, example().title)
  const theme = example()
  theme.fonts.body = '\u201COpen Sans\u201D, sans-serif'
  const { theme: made } = checkTheme(theme)
  assert.equal(made.fonts.body, '"Open Sans", sans-serif')
  assert.ok(webFonts(made).includes('Open Sans'))
})

test('a huge or a hostile text is dealt with at once', () => {
  const start = performance.now()
  const theme = example()
  theme.sizes.frame = '1'.repeat(80_000)
  checkTheme(theme)
  assert.equal(readAnswer(`{"title": "${'x'.repeat(400_000)}"}`), undefined)
  assert.ok(performance.now() - start < 1000)
})

test('what passes the check also passes the build, which reads the stylesheet strictly', async () => {
  const theme = example()
  theme.ui.layout.root += ' max-[md]:p-1 min-[foo]:p-1 min-[768]:p-1 min-[900px]:p-2 max-[48.5rem]:p-3 min-w-[12ch]'
  theme.prose.blockquote = { quotes: '"„" "“"' }
  const { theme: made, problems } = checkTheme(theme)
  assert.deepEqual(problems.map(({ kind }) => kind), ['class', 'class', 'class'])
  assert.equal(made.prose.blockquote.quotes, '"„" "“"')
  const css = (await compile(themeStylesheet(made), options)).build([...classesOfTheme(made).keys()])
  const { code } = transform({ filename: 'theme.css', code: Buffer.from(css), minify: true })
  assert.match(String(code), /900px/)
  assert.match(String(code), /48\.5rem/)
})

test('decoration and other parts are not taken for hidden', () => {
  for (const [part, key, classes] of [
    ['menu', 'link', 'after:w-0 hover:after:w-full'], ['menu', 'link', 'before:opacity-0 hover:before:opacity-100'],
    ['menu', 'item', 'before:hidden'], ['menu', 'root', '[&_svg]:hidden empty:hidden print:hidden'], ['page', 'center', 'w-0 flex-1']
  ]) {
    const theme = example()
    theme.ui[part][key] += ` ${classes}`
    assert.deepEqual(kinds(theme), [], classes)
  }
  const theme = example()
  theme.ui.menu.root += ' [&>*]:hidden'
  assert.ok(kinds(theme).includes('hidden'))
})

test('typographic quotes may be what a class shows', () => {
  const theme = example()
  theme.ui.post.title += ' before:content-[\'“\']'
  const { theme: made, problems } = checkTheme(theme)
  assert.deepEqual(problems, [])
  assert.ok(made.ui.post.title.includes('“'))
})

test('names every object has are not properties either, and garbled text is read at once', () => {
  const theme = example()
  theme.prose.p = { constructor: 'x' }
  checkTheme(theme)
  const start = performance.now()
  readAnswer('a```\n'.repeat(50_000))
  readAnswer('```\n'.repeat(60_000))
  assert.ok(performance.now() - start < 1000)
})
