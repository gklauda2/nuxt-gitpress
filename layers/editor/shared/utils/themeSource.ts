// The WordPress themes a theme of the blog can follow: what the directory of
// WordPress says about them, and what an AI is given of one. Server, screen and
// tests share it.

/** A theme as the search of the directory lists it. */
export interface WordpressTheme {
  slug: string
  name: string
  version: string
  // Name of its picture: `screenshot.png`, in some themes another format.
  picture: string
  installs: number
}

/** What the AI gets to read of a theme. */
export interface ThemeSource {
  version: string
  // Its stylesheet and, in a block theme, its `theme.json`; empty if there is none.
  stylesheet: string
  settings: string
}

export const THEME_SLUG = /^[a-z0-9][a-z0-9_-]{0,80}$/
export const THEME_VERSION = /^[\w.-]{1,40}$/
export const THEME_PICTURE = /^screenshot\.(?:png|jpe?g|webp|gif)$/

// More than a chat takes in one message helps nobody.
const STYLESHEET_LIMIT = 60_000
const SETTINGS_LIMIT = 30_000

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'', nbsp: ' ' }
function decode(text: string): string {
  return text.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (whole, decimal?: string, hex?: string, name?: string) => {
    const code = decimal ? Number(decimal) : hex ? parseInt(hex, 16) : undefined
    if (code !== undefined) return code > 0 && code <= 0x10FFFF ? String.fromCodePoint(code) : ''
    return ENTITIES[name?.toLowerCase() ?? ''] ?? whole
  })
}

/** One theme of an answer of the directory, or nothing if it lacks what we need. */
export function wordpressTheme(entry: unknown): WordpressTheme | undefined {
  const { slug, name, version, screenshot_url: picture, active_installs: installs } = (entry ?? {}) as Record<string, unknown>
  if (typeof slug !== 'string' || !THEME_SLUG.test(slug)) return undefined
  if (typeof version !== 'string' || !THEME_VERSION.test(version)) return undefined
  const file = String(picture ?? '').split('?')[0]?.split('/').pop() ?? ''
  return {
    slug,
    name: decode(String(name ?? slug)).trim() || slug,
    version,
    picture: THEME_PICTURE.test(file) ? file : '',
    installs: typeof installs === 'number' ? installs : 0
  }
}

/**
 * A stylesheet without what says nothing about the look: comments, embedded
 * files, white space. Cut at the end of a rule if it is still too long.
 */
export function shortStylesheet(css: string, limit = STYLESHEET_LIMIT): string {
  const short = css
    // Each up to the end if it is never closed: looking for the end again from
    // every beginning would take minutes in a broken file.
    .replace(/\/\*[\s\S]*?(?:\*\/|$)/g, '')
    .replace(/\s+/g, ' ')
    .replace(/@font-face ?\{[^}]*(?:\}|$)/gi, '')
    .replace(/url\( ?(['"]?)data:[\s\S]*?(?:\1 ?\)|$)/gi, 'url()')
    .replace(/ ?([{};]) ?/g, '$1')
    .replace(/\}/g, '}\n')
    .trim()
  if (short.length <= limit) return short
  const end = short.lastIndexOf('}\n', limit)
  return short.slice(0, end > 0 ? end + 1 : limit)
}

/** The parts of a `theme.json` of WordPress that describe the look. */
export function shortSettings(text: string, limit = SETTINGS_LIMIT): string {
  try {
    const { settings, styles } = JSON.parse(text) as { settings?: Record<string, unknown>, styles?: unknown }
    const { color, layout, spacing, typography, custom } = settings ?? {}
    const short = JSON.stringify({ settings: { color, layout, spacing, typography, custom }, styles })
    return short === '{"settings":{}}' ? '' : short.slice(0, limit)
  } catch {
    return ''
  }
}

/** The stylesheets of the theme itself a page of its preview loads. */
export function stylesheetsOfPage(html: string, slug: string): string[] {
  const addresses = [...html.matchAll(/<link\b[^>]*(?:>|$)/gi)]
    .map(([tag]) => (/\brel=(['"])stylesheet\1/i.test(tag) ? /\bhref=(['"])(.*?)\1/i.exec(tag)?.[2] : undefined))
    .filter(address => address !== undefined)
    .map(address => decode(address).replace(/^\/\//, 'https://'))
  // Only from the host of the preview, whatever the page says.
  return [...new Set(addresses)].filter((address) => {
    if (!URL.canParse(address)) return false
    const { protocol, host, pathname } = new URL(address)
    return protocol === 'https:' && host === 'wp-themes.com' && pathname.includes(`/themes/${slug}/`) && pathname.endsWith('.css') && !/rtl|print|editor/.test(pathname)
  }).slice(0, 5)
}
