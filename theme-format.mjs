// A theme as data: `themes/<name>/theme.json` in the repository of a blog.
//
// The file names values and classes and holds no code. The assistant of the
// administration writes it from the answer of an AI, the build turns it into
// a theme (`theme-build.mjs`), and the preview does the same in the browser.
// All three read it through `checkTheme`, which lets nothing through that is
// not listed here: whatever somebody pastes, it can only change the look.
//
// Free of Node and of the browser, so that both can use it.

/** The file of a theme that is data, in its folder. */
export const THEME_FILE = 'theme.json'

const REQUIRED_COLORS = ['page', 'surface', 'line', 'ink', 'muted', 'link', 'accent', 'bar', 'bar-ink']
const COLOR_NAME = /^[a-z][a-z0-9-]{1,24}$/
// `text-title` and `bg-cover` are not colours: a colour of that name would take
// the place of the size or the position.
const NOT_COLORS = new Set(['title', 'body', 'meta', 'xs', 'sm', 'md', 'base', 'lg', 'xl', 'none', 'auto', 'left', 'center', 'right', 'start', 'end', 'top', 'bottom', 'justify', 'wrap', 'nowrap', 'balance', 'pretty', 'clip', 'ellipsis', 'cover', 'contain', 'fixed', 'local', 'scroll', 'repeat', 'solid', 'dashed', 'dotted', 'double', 'hidden', 'collapse', 'separate', 'frame-width', 'pattern-page', 'pattern-canvas', 'pattern-bar', 'bar-gradient'])
const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i
const LENGTH = /^(?:0|(?:\d{1,5}(?:\.\d{1,5})?|\.\d{1,5})(?:rem|px|em))$/
const GRADIENT = /^(?:none|(?:repeating-)?(?:linear|radial|conic)-gradient\()/
const FONT_END = /(?:sans-serif|serif|monospace|system-ui)\s*$/
const MENU_MODES = ['modal', 'slideover', 'drawer']

// What a value of CSS or a list of classes may not contain: anything that ends
// the declaration it stands in, or names an address. Nobody who reads the blog
// is to be reported to a foreign server by its theme.
const VALUE = /^[^;{}@\\<>]*$/
const CLASSES = /^[^;{}@\\<"`]*$/
const ADDRESS = /url\s*\(|image-set|src\s*\(|expression|javascript:|https?:|\/\//i

// Functions of Tailwind that fail the whole stylesheet if they do not know what
// they are given.
const FUNCTIONS = /(?:theme|--alpha|--spacing)\s*\(/i

/** Whether every quote and bracket is closed: an open one swallows what follows, in the stylesheet and in a list of classes. */
function isWhole(value) {
  const open = []
  let quote = ''
  for (const sign of value) {
    if (quote) {
      if (sign === quote) quote = ''
    }
    else if (sign === '"' || sign === '\'') quote = sign
    else if (sign === '(' || sign === '[') open.push(sign === '(' ? ')' : ']')
    else if ((sign === ')' || sign === ']') && open.pop() !== sign) return false
  }
  return !quote && !open.length && !value.includes('/*') && !value.includes('*/')
}

/** Some chats replace the quotes of what is copied by typographic ones. */
const straight = text => text.replace(/[\u201C-\u201F]/g, '"').replace(/[\u2018-\u201B]/g, '\'')

/** The value as it was meant: typographic quotes stay where plain ones are around them, as in content-['“']. */
const plainQuotes = value => (/["']/.test(value) && isWhole(value) ? value : straight(value))

// A width in a class such as min-[900px]: anything but a plain length becomes a
// media query the build fails at.
const BREAKPOINT = /(?:^|[:-])(?:min|max)-\[(?!(?:\d+(?:\.\d+)?|\.\d+)(?:px|rem|em)\])/

/** The elements of a text a theme may format. */
const TEXT_ELEMENTS = new Set(['p', 'ul', 'ol', 'li', 'blockquote', 'h2', 'h3', 'h4', 'a', 'a:hover', 'img', 'pre', 'code', 'hr', 'table', 'th', 'td', 'h2 a', 'h3 a', 'h4 a'])

// Classes of our own stylesheet, and the colours Nuxt UI brings: Tailwind alone
// does not know them.
const OWN_CLASSES = new Set(['prose-body', 'prose-compact', 'bg-pattern-page', 'bg-pattern-canvas', 'bg-pattern-bar', 'bg-bar-gradient'])
const BACKGROUNDS = { page: 'bg-pattern-page', canvas: 'bg-pattern-canvas', bar: 'bg-bar-gradient' }
const NUXT_UI_COLOR = /(?:^|:)(?:text|bg|border|ring|outline|divide|fill|stroke)-(?:default|muted|dimmed|toned|highlighted|inverted|elevated|accented|primary)(?:\/\d+)?!?$/

/**
 * The parts of a page a theme gives classes to: `blog.ui` in the
 * `app.config.ts` of the core. An empty list is a part without parts of its
 * own. The picture opened in full size looks the same in every theme.
 */
export const THEME_PARTS = {
  layout: ['root', 'frame'],
  page: ['root', 'center', 'right'],
  header: ['root', 'container', 'left', 'center', 'right', 'title', 'toggle', 'content', 'overlay', 'header', 'body'],
  banner: [], bannerImage: [], bannerTitle: [], bannerTagline: [], bannerIcon: [], bannerBackdrop: [],
  headerImage: [], headerChannels: [],
  menu: ['root', 'list', 'item', 'link'],
  post: ['root', 'body', 'title', 'titleLink', 'meta', 'date', 'description', 'image', 'footer', 'more'],
  box: ['root', 'container', 'wrapper', 'body', 'title', 'description'],
  footer: ['root', 'container', 'left', 'center', 'right'],
  pager: ['root', 'older', 'newer'],
  terms: ['root', 'link'],
  slider: ['root', 'toggle', 'slide', 'caption', 'title', 'description', 'dot'],
  article: ['root', 'title', 'body'],
  links: ['categories', 'link', 'count', 'nested', 'posts'],
  channels: ['root', 'link', 'icon'],
  heading: ['root', 'label'],
  list: ['posts', 'empty', 'pagination'],
  pages: ['list', 'item', 'current', 'previous', 'next', 'gap', 'more'],
  sidebar: ['more']
}
// Left out, these mean "not there"; anything else left out is an oversight.
const OPTIONAL_PARTS = new Set(['bannerImage', 'bannerTagline', 'bannerIcon', 'bannerBackdrop', 'headerImage', 'headerChannels', 'menu.list', 'list.posts', 'pages.list', 'pages.item', 'pages.current', 'pages.previous', 'pages.next', 'pages.gap', 'pages.more'])

const VIEWER = {
  link: 'cursor-zoom-in outline-none focus-visible:[&>img]:outline-2 focus-visible:[&>img]:outline-offset-2 focus-visible:[&>img]:outline-link',
  overlay: 'bg-black/85',
  content: 'divide-y-0 bg-transparent ring-0 shadow-none',
  stage: 'flex size-full cursor-zoom-out items-center justify-center p-2 sm:p-6',
  image: 'max-h-full max-w-full object-contain',
  close: 'absolute top-2 end-2 z-10'
}

// Parts without which something cannot be reached or read any more. The picture
// of a page does not tell an AI that they are gone. The second list may give way
// to the menu of a wide screen.
const NEVER_HIDDEN = ['layout.root', 'layout.frame', 'page.root', 'page.center', 'page.right', 'menu.root', 'menu.list', 'menu.item', 'menu.link', 'post.root', 'post.body', 'post.title', 'post.description', 'article.root', 'article.title', 'article.body', 'box.root', 'box.container', 'box.wrapper', 'box.body', 'box.description', 'list.posts', 'list.pagination', 'pages.list', 'pages.item', 'pages.current', 'pages.previous', 'pages.next', 'pages.more', 'links.link', 'terms.root', 'slider.toggle']
const HIDDEN_WHEN_WIDE = ['header.toggle', 'header.content', 'header.body', 'sidebar.more']
const HIDES = /(?:^|:)!?(?:hidden|invisible|sr-only|opacity-0|size-0|[wh]-0|\[(?:display:none|visibility:hidden|opacity:0)\])!?$/
// These concern something else than the part itself, or a part with nothing in it.
const ELSEWHERE = /(?:^|:)(?:before|after|marker|placeholder|selection|file|print|empty|\[&(?![^\]]*\*\])[^\]]*\]):/
const HIDES_WIDE = /^(?:md|lg|xl|2xl):!?(?:hidden|\[display:none\])!?$/
const SHOWS = /^(?:sm|md|lg|xl|2xl):!?(?:block|flex|grid|inline|inline-block|inline-flex|contents)!?$/
// The same in a rule for the elements of a text.
const HIDING = { 'display': /^none\b/, 'visibility': /^(?:hidden|collapse)\b/, 'opacity': /^0(?:\.0+)?%?(?: |$)/, 'font-size': /^0(?:[a-z]+)?(?: |$)/ }

/**
 * @typedef {'unreadable' | 'missing' | 'unknown' | 'value' | 'address' | 'contrast' | 'hidden' | 'class' | 'font'} ThemeProblemKind
 * @typedef {{ kind: ThemeProblemKind, stop: boolean, text: string }} ThemeProblem
 *   `stop`: without this there is no theme to show. `text`: in English, for the AI.
 * @typedef {Record<string, string>} Classes
 * @typedef {{
 *   title: string, basedOn: string, notes: string,
 *   menuMode: 'modal' | 'slideover' | 'drawer', menuSide: 'left' | 'right',
 *   postOrientation: 'vertical' | 'horizontal', postTiles: boolean,
 *   fonts: { body: string, heading: string, weights: number[] },
 *   colors: Record<string, string>,
 *   sizes: { frame: string, thumb: string, title: string[], titleLeading: number, body: string[], bodyLeading: number, meta: string, metaLeading: number },
 *   shadows: Record<string, string>, backgrounds: Record<string, string>,
 *   prose: Record<string, Classes>, compact: Record<string, Classes>,
 *   ui: Record<string, string | Classes>
 * }} Theme
 */

/** Brightness as WCAG measures it, 0 to 1. */
export function luminance(hex) {
  const digits = hex.length === 4 ? [...hex.slice(1)].map(digit => digit + digit) : hex.slice(1).match(/../g)
  const [red, green, blue] = digits.map(pair => parseInt(pair, 16) / 255).map(part => (part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4))
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function contrast(one, other) {
  const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a)
  return (light + 0.05) / (dark + 0.05)
}

// Far more than a theme needs.
const ANSWER_LIMIT = 300_000

const isObject = value => typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * The object in an answer of a chat: the whole text, a block of code in it, or
 * whatever stands between the first and the last brace. Nothing if there is none.
 * @param {string} text
 * @returns {Record<string, unknown> | undefined}
 */
export function readAnswer(text) {
  const plain = String(text ?? '').replace(/^\uFEFF/, '')
  if (plain.length > ANSWER_LIMIT) return undefined
  const blocks = [...plain.matchAll(/^[^\S\n]*```[a-z]*[^\S\n]*\r?\n([\s\S]*?)\r?\n[^\S\n]*```/gim)].map(match => match[1])
  const braces = plain.slice(plain.indexOf('{'), plain.lastIndexOf('}') + 1)
  let best
  const candidates = [plain, ...blocks, braces].filter(candidate => /^\s*\{/.test(candidate))
  for (const candidate of [...candidates, ...candidates.map(straight)]) {
    try {
      const value = JSON.parse(candidate)
      // The longest one: an answer may quote a part before it gives the whole.
      if (isObject(value) && (!best || Object.keys(value).length > Object.keys(best).length)) best = value
    }
    catch {
      // Not this one.
    }
  }
  return best
}

/**
 * Reads what claims to be a theme. Only what is listed above gets into the
 * theme returned; everything else is left out and named as a problem. There is
 * no theme if one of the problems is a `stop`.
 * @param {unknown} raw
 * @returns {{ theme?: Theme, problems: ThemeProblem[] }}
 */
export function checkTheme(raw) {
  /** @type {ThemeProblem[]} */
  const problems = []
  const report = (kind, text, stop = false) => {
    problems.push({ kind, stop, text })
  }
  if (!isObject(raw)) {
    report('unreadable', 'The answer contains no valid JSON object. Send the complete theme as one JSON object in one code block.', true)
    return { problems }
  }

  const unknown = (at, value, keys) => {
    for (const key of Object.keys(isObject(value) ? value : {})) if (!keys.includes(key)) report('unknown', `${at}${key.slice(0, 60)}: there is no such key`)
  }
  // The text of a value, or nothing if it may not be used.
  const text = (at, given) => {
    if (typeof given !== 'string') {
      report('value', `${at}: must be a text`)
      return undefined
    }
    const value = plainQuotes(given)
    if (ADDRESS.test(value)) {
      report('address', `${at}: addresses are not allowed ("${value.slice(0, 60)}")`)
      return undefined
    }
    if (!VALUE.test(value)) {
      report('value', `${at}: contains characters that are not allowed ("${value.slice(0, 60)}")`)
      return undefined
    }
    if (!isWhole(value)) {
      report('value', `${at}: a quote or a bracket is not closed ("${value.slice(0, 60)}")`)
      return undefined
    }
    if (FUNCTIONS.test(value)) {
      report('value', `${at}: functions of Tailwind are not allowed, use var(--color-…) or a plain value ("${value.slice(0, 60)}")`)
      return undefined
    }
    return value.trim().replace(/\s+/g, ' ')
  }
  const oneOf = (key, allowed) => {
    if (raw[key] === undefined || allowed.includes(raw[key])) return raw[key] ?? allowed[0]
    report('value', `${key}: must be one of ${allowed.map(value => JSON.stringify(value)).join(', ')}`)
    return allowed[0]
  }

  unknown('', raw, ['name', 'title', 'basedOn', 'headerLayout', 'menuMode', 'menuSide', 'postOrientation', 'postTiles', 'fonts', 'colors', 'sizes', 'shadows', 'backgrounds', 'prose', 'compact', 'ui', 'notes'])
  const words = (value, length) => (typeof value === 'string' ? value.trim().slice(0, length) : '')

  // --- fonts ----------------------------------------------------------------
  const givenFonts = isObject(raw.fonts) ? raw.fonts : {}
  unknown('fonts.', givenFonts, ['body', 'heading', 'weights'])
  const font = (key) => {
    const value = givenFonts[key] === undefined ? undefined : text(`fonts.${key}`, typeof givenFonts[key] === 'string' ? straight(givenFonts[key]) : givenFonts[key])
    if (value && FONT_END.test(value)) return value
    report(givenFonts[key] === undefined ? 'missing' : 'value', `fonts.${key}: a list of fonts is needed that ends in sans-serif, serif or monospace`, true)
    return 'sans-serif'
  }
  const fonts = { body: font('body'), heading: font('heading'), weights: [400, 700] }
  if (Array.isArray(givenFonts.weights) && givenFonts.weights.length && givenFonts.weights.every(weight => Number.isInteger(weight) && weight >= 100 && weight <= 900)) {
    fonts.weights = [...new Set(givenFonts.weights)].sort((a, b) => a - b).slice(0, 6)
  }
  else report('value', 'fonts.weights: must be a list of numbers from 100 to 900')

  // --- colours --------------------------------------------------------------
  const colors = {}
  for (const [name, value] of Object.entries(isObject(raw.colors) ? raw.colors : {})) {
    const required = REQUIRED_COLORS.includes(name)
    if (NOT_COLORS.has(name)) report('value', `colors.${name}: this name already means something else in classes such as text-${name}, choose another one`)
    else if (!COLOR_NAME.test(name)) report('value', `colors.${name.slice(0, 60)}: not a valid name`)
    else if (typeof value !== 'string' || !HEX.test(value)) report('value', `colors.${name}: must be a hex value such as #21759b`, required)
    else colors[name] = value.toLowerCase()
  }
  for (const name of REQUIRED_COLORS) if (!isObject(raw.colors) || !(name in raw.colors)) report('missing', `colors.${name} is missing`, true)

  // --- sizes ----------------------------------------------------------------
  const givenSizes = isObject(raw.sizes) ? raw.sizes : {}
  unknown('sizes.', givenSizes, ['frame', 'thumb', 'title', 'titleLeading', 'body', 'bodyLeading', 'meta', 'metaLeading'])
  const needed = (key, valid, hint) => {
    if (valid(givenSizes[key])) return givenSizes[key]
    report(givenSizes[key] === undefined ? 'missing' : 'value', `sizes.${key}: ${hint}`, true)
    return undefined
  }
  const isLength = value => typeof value === 'string' && LENGTH.test(value)
  const isPair = value => Array.isArray(value) && value.length === 2 && value.every(isLength)
  const isLeading = value => typeof value === 'number' && value >= 0.8 && value <= 4
  const sizes = {
    frame: needed('frame', isLength, 'a length in rem or px is needed'),
    thumb: needed('thumb', value => value === '100%' || isLength(value), 'a length in rem or px is needed'),
    title: needed('title', isPair, 'two lengths are needed, [narrow screen, wide screen]'),
    titleLeading: needed('titleLeading', isLeading, 'a number is needed, for example 1.2'),
    body: needed('body', isPair, 'two lengths are needed, [narrow screen, wide screen]'),
    bodyLeading: needed('bodyLeading', isLeading, 'a number is needed, for example 1.7'),
    meta: needed('meta', isLength, 'a length in rem or px is needed'),
    metaLeading: needed('metaLeading', isLeading, 'a number is needed, for example 1.5')
  }

  // --- shadows and backgrounds ----------------------------------------------
  const plain = (part, keys, valid, hint) => {
    const values = {}
    unknown(`${part}.`, raw[part], keys)
    for (const key of keys) {
      if (raw[part]?.[key] === undefined) continue
      const value = text(`${part}.${key}`, raw[part][key])
      if (value === undefined) continue
      if (valid(value)) values[key] = value
      else report('value', `${part}.${key}: ${hint}`)
    }
    return values
  }
  const shadows = plain('shadows', ['frame', 'box'], Boolean, 'must be a shadow or "none"')
  const backgrounds = plain('backgrounds', Object.keys(BACKGROUNDS), value => GRADIENT.test(value), 'only gradients or "none" are allowed')

  // --- the text of posts ----------------------------------------------------
  const rulesOf = (part) => {
    const rules = {}
    for (const [selector, declarations] of Object.entries(isObject(raw[part]) ? raw[part] : {})) {
      const names = selector.split(',').map(name => name.trim())
      const stranger = names.find(name => !TEXT_ELEMENTS.has(name))
      if (stranger !== undefined) {
        report('unknown', `${part}: the selector "${stranger.slice(0, 60)}" is not allowed`)
        continue
      }
      const kept = {}
      for (const [property, given] of Object.entries(isObject(declarations) ? declarations : {})) {
        if (!/^(?:--)?[a-z][a-z-]*$/.test(property)) {
          report('value', `${part}.${selector}: "${property.slice(0, 60)}" is not a CSS property`)
          continue
        }
        const value = text(`${part}.${selector}.${property}`, given)
        if (!value) continue
        if (selector !== 'hr' && Object.hasOwn(HIDING, property) && HIDING[property].test(value)) report('hidden', `${part}.${selector}: "${property}: ${value}" hides a part readers need`)
        else kept[property] = value
      }
      rules[names.join(', ')] = kept
    }
    return rules
  }
  const prose = rulesOf('prose')
  const compact = rulesOf('compact')
  // Not everybody tells a link by its colour.
  const link = prose.a?.['text-decoration'] ?? prose.a?.['text-decoration-line'] ?? prose.a?.['border-bottom']
  if (!link || link.startsWith('none')) {
    if (prose.a) report('value', 'prose.a: links in the text must be underlined')
    prose.a = { color: 'var(--color-link)', ...prose.a, 'text-decoration': 'underline' }
  }

  // --- the classes of every part --------------------------------------------
  const given = isObject(raw.ui) ? raw.ui : {}
  if (!isObject(raw.ui)) report('missing', 'ui is missing: the classes of every part', true)
  // The viewer may stay from the example.
  unknown('ui.', given, [...Object.keys(THEME_PARTS), 'viewer'])
  const ui = {}
  const classesOf = (at, value) => {
    if (value === undefined) {
      if (!OPTIONAL_PARTS.has(at) && isObject(raw.ui)) report('missing', `ui.${at} is missing`)
      return ''
    }
    if (typeof value !== 'string') {
      report('value', `ui.${at}: must be a text`)
      return ''
    }
    // One by one: a class that cannot be used does not take the others along.
    return value.split(/\s+/).map(plainQuotes).filter((name) => {
      if (!name) return false
      const address = ADDRESS.test(name)
      const wrong = address
        ? 'addresses are not allowed'
        : !CLASSES.test(name) || !isWhole(name)
            ? 'not a valid class, look for a quote, a bracket or a character that does not belong there'
            : FUNCTIONS.test(name)
              ? 'functions of Tailwind are not allowed in a class, use var(--color-…) or a plain value'
              : BREAKPOINT.test(name) ? 'min-[…] and max-[…] need a length such as 900px' : ''
      if (!wrong) return true
      report(address ? 'address' : 'class', `ui.${at}: ${wrong} ("${name.slice(0, 60)}")`)
      return false
    }).join(' ')
  }
  for (const [part, keys] of Object.entries(THEME_PARTS)) {
    if (!keys.length) {
      ui[part] = classesOf(part, given[part])
      continue
    }
    unknown(`ui.${part}.`, given[part], keys)
    const own = isObject(given[part]) ? given[part] : {}
    ui[part] = Object.fromEntries(keys.map(key => [key, classesOf(`${part}.${key}`, own[key])]))
  }
  const at = (path) => {
    const [part, key] = path.split('.')
    return (key ? ui[part][key] : ui[part]).split(' ').filter(Boolean)
  }

  // --- what must stay reachable and readable ----------------------------------
  const gone = (path, allowed) => {
    const names = at(path)
    const grows = names.some(name => /^(?:flex-1|flex-auto|grow)$/.test(name))
    return names.filter(name => HIDES.test(name) && !ELSEWHERE.test(name) && !(name === 'w-0' && grows) && !allowed?.test(name) && !(!name.includes(':') && names.some(other => SHOWS.test(other))))
  }
  for (const [paths, allowed] of [[NEVER_HIDDEN, undefined], [HIDDEN_WHEN_WIDE, HIDES_WIDE]]) {
    for (const path of paths) {
      const names = gone(path, allowed)
      if (names.length) report('hidden', `ui.${path}: "${names.join(' ')}" hides a part readers need`)
    }
  }
  if (gone('header.title').length && (gone('banner').length || gone('bannerTitle').length)) report('hidden', 'The name of the site is nowhere to be seen: show it in ui.header.title, or in ui.banner with ui.bannerTitle')
  // A blog with a header image shows it in place of the name, unless the theme has another place for it.
  else if (gone('header.title').length && gone('bannerImage').length && !ui.headerImage && !ui.bannerBackdrop) report('hidden', 'ui.bannerImage: in a blog with a header image neither that nor the name of the site is to be seen: show the image here, or give it a place with ui.headerImage or ui.bannerBackdrop')
  for (const path of ['post.description', 'article.body']) {
    if (at(path).includes('prose-body')) continue
    if (isObject(raw.ui)) report('missing', `ui.${path}: "prose-body" is missing, without it the text has no look`)
    const [part, key] = path.split('.')
    ui[part][key] = `prose-body ${ui[part][key]}`.trim()
  }

  // The text stands on the frame if that has a colour of its own, otherwise on the page.
  const ground = ['layout.frame', 'layout.root'].flatMap(at).map(name => /^bg-(.+)$/.exec(name)?.[1]).find(name => name && Object.hasOwn(colors, name)) ?? 'page'
  for (const [front, back] of [['ink', ground], ['muted', ground], ['link', ground], ...(ground === 'surface' ? [] : [['ink', 'surface'], ['muted', 'surface'], ['link', 'surface']]), ['bar-ink', 'bar']]) {
    if (!colors[front] || !colors[back]) continue
    const ratio = contrast(colors[front], colors[back])
    if (ratio < 4.5) report('contrast', `The colour ${front} (${colors[front]}) on ${back} (${colors[back]}) has a contrast of ${ratio.toFixed(2)} : 1, at least 4.5 : 1 is needed`)
  }

  const theme = {
    title: words(raw.title, 60),
    basedOn: words(raw.basedOn, 120),
    menuMode: oneOf('menuMode', ['slideover', ...MENU_MODES.filter(mode => mode !== 'slideover')]),
    menuSide: oneOf('menuSide', ['left', 'right']),
    postOrientation: oneOf('postOrientation', ['vertical', 'horizontal']),
    postTiles: oneOf('postTiles', [false, true]),
    fonts, colors, sizes, shadows, backgrounds, prose, compact, ui,
    notes: words(raw.notes, 1000)
  }
  return problems.some(problem => problem.stop) ? { problems } : { theme, problems }
}

/** Every class a theme names, with the places that name it. */
export function classesOfTheme(theme) {
  /** @type {Map<string, string[]>} */
  const found = new Map()
  const collect = (at, value) => {
    for (const name of value.split(' ').filter(Boolean)) found.set(name, [...(found.get(name) ?? []), at])
  }
  for (const [part, value] of Object.entries(theme.ui)) {
    if (typeof value === 'string') collect(`ui.${part}`, value)
    else for (const [key, classes] of Object.entries(value)) collect(`ui.${part}.${key}`, classes)
  }
  return found
}

/**
 * The classes that do nothing because they do not exist. `toCss` is what
 * Tailwind makes of a list of names: a rule for each, or nothing.
 * @param {Theme} theme
 * @param {(names: string[]) => Array<string | null>} toCss
 * @returns {ThemeProblem[]}
 */
export function unknownClasses(theme, toCss) {
  const classes = classesOfTheme(theme)
  const names = [...classes.keys()].filter(name => !OWN_CLASSES.has(name) && !/^(?:group|peer)(?:\/[\w-]+)?$/.test(name))
  return toCss(names).flatMap((css, index) => {
    const name = names[index] ?? ''
    if (css || NUXT_UI_COLOR.test(name)) return []
    return [{ kind: /** @type {const} */ ('class'), stop: false, text: `${classes.get(name)?.join(', ')}: the class "${name}" does not exist` }]
  })
}

/** The parts of a web font a blog loads, in the preview as in the build. */
export const FONT_SUBSETS = ['latin', 'latin-ext', 'cyrillic', 'greek']

/** The families a theme names before the general one, without those every system has. */
export function webFonts(theme) {
  const system = /^(?:arial|helvetica(?: neue)?|georgia|times(?: new roman)?|verdana|tahoma|trebuchet ms|courier(?: new)?|consolas|menlo|monaco|segoe ui|roboto mono fallback|palatino(?: linotype)?|garamond|baskerville|cambria|calibri|lucida.*|impact|-apple-system|blinkmacsystemfont|system-ui|ui-.*|sans-serif|serif|monospace|cursive|fantasy|inherit)$/i
  const families = [theme.fonts.body, theme.fonts.heading].flatMap(list => list.split(',')).map(name => name.trim().replace(/^['"]|['"]$/g, ''))
  return [...new Set(families.filter(name => name && !system.test(name) && !name.startsWith('var(')))]
}

function themeBlock({ fonts, colors, sizes, shadows }) {
  const line = (name, value) => `  --${name}: ${value};`
  return [
    '@theme {',
    line('font-body', fonts.body),
    line('font-heading', fonts.heading),
    line('font-sans', 'var(--font-body)'),
    ...Object.entries(colors).map(([name, value]) => line(`color-${name}`, value)),
    ...['canvas', 'surface-pinned', 'frame'].filter(name => !(name in colors)).map(name => line(`color-${name}`, { 'canvas': 'var(--color-page)', 'surface-pinned': 'var(--color-surface)', 'frame': 'transparent' }[name])),
    line('container-frame', sizes.frame),
    line('spacing-thumb', sizes.thumb),
    line('shadow-frame', shadows.frame ?? 'none'),
    line('shadow-box', shadows.box ?? 'none'),
    line('text-title', 'var(--title-size)'),
    line('text-title--line-height', sizes.titleLeading),
    line('text-body', 'var(--body-size)'),
    line('text-body--line-height', sizes.bodyLeading),
    line('text-meta', sizes.meta),
    line('text-meta--line-height', sizes.metaLeading),
    '}'
  ].join('\n')
}

/**
 * The stylesheet of a theme. `sources` are lines that tell Tailwind where to
 * look for classes; the preview hands over the classes itself and needs none.
 * @param {Theme} theme
 * @param {string[]} [sources]
 */
export function themeStylesheet(theme, sources = []) {
  const rule = (selector, declarations) => `${selector} {\n${declarations.map(line => `  ${line}`).join('\n')}\n}`
  const rules = (scope, part) => Object.entries(part).map(([selector, declarations]) =>
    rule(selector.split(', ').map(name => `${scope} ${name}`).join(',\n'), Object.entries(declarations).map(([property, value]) => `${property}: ${value};`)))
  const dark = luminance(theme.colors.page) < 0.18
  return [
    '@import "tailwindcss";\n@import "@nuxt/ui";',
    ...sources,
    rule(':root', [`--body-size: ${theme.sizes.body[0]};`, `--title-size: ${theme.sizes.title[0]};`]),
    `@media (min-width: 48rem) {\n  :root {\n    --body-size: ${theme.sizes.body[1]};\n    --title-size: ${theme.sizes.title[1]};\n  }\n}`,
    themeBlock(theme),
    ...Object.entries(BACKGROUNDS).map(([key, name]) => `@utility ${name} {\n  background-image: ${theme.backgrounds[key] ?? 'none'};\n}`),
    rule('.prose-body', ['overflow-wrap: anywhere;']),
    rule('.prose-body > div > :last-child,\n.prose-body > :last-child', ['margin-bottom: 0;']),
    rule('.prose-body img', ['max-width: 100%;', 'height: auto;']),
    rule('.prose-body h2 a,\n.prose-body h3 a,\n.prose-body h4 a', ['color: inherit;']),
    ...rules('.prose-body', theme.prose),
    rule('.prose-compact', ['font-size: 0.875rem;', 'line-height: 1.5;']),
    // A link on a line of its own needs room around it to be hit with a finger.
    rule('.prose-compact a', ['display: inline-block;', 'padding-block: 0.3rem;']),
    ...rules('.prose-compact', theme.compact),
    rule(':root,\n.dark', [
      '--ui-primary: var(--color-accent);',
      '--ui-text-muted: var(--color-muted);',
      // The parts Nuxt UI colours by itself, such as the search window.
      ...(dark
        ? ['color-scheme: dark;', '--ui-text-inverted: var(--color-page);', '--ui-bg: var(--color-page);', '--ui-bg-elevated: var(--color-surface);', '--ui-text: var(--color-ink);', '--ui-text-highlighted: var(--color-ink);', '--ui-text-toned: var(--color-ink);', '--ui-border: var(--color-line);', '--ui-border-accented: var(--color-line);']
        : [])
    ])
  ].join('\n\n') + '\n'
}

/**
 * How wide the picture of a post is shown, so that the browser loads a version
 * that is sharp enough; empty for a thumbnail.
 */
function imageSizes(theme) {
  const wide = /(?:^|:)w-(?:full|auto|\[calc)/.test(theme.ui.post.image) || theme.sizes.thumb === '100%'
  const pixels = parseFloat(theme.sizes.thumb) * (/r?em$/.test(theme.sizes.thumb) ? 16 : 1)
  if (!wide && pixels <= 320) return { list: '', post: '' }
  if (!wide) return { list: `min(100vw, ${Math.round(pixels)}px)`, post: `min(100vw, ${Math.round(pixels)}px)` }
  return { list: theme.postTiles ? '(min-width: 48rem) 50vw, 100vw' : '(min-width: 48rem) 65vw, 100vw', post: '(min-width: 48rem) 65vw, 100vw' }
}

/** What a theme says in its `app.config.ts`, under `blog`. */
export function themeConfig(theme) {
  const { menuMode, menuSide, postOrientation, postTiles, ui } = theme
  return { menuMode, menuSide, postOrientation, postTiles, postImageSizes: imageSizes(theme), ui: { ...ui, viewer: VIEWER } }
}

/** The text of `theme.json`. */
export function serializeTheme(theme) {
  return `${JSON.stringify(theme, null, 2)}\n`
}
