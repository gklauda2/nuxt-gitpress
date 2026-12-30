import { sitePath } from './filePath'
import { CAPTION_CLASS } from './imagePlace'
import { isAudioAddress } from './media'

// The feed of the blog (RSS 2.0), as text. Readers of feeds show the text of
// a post outside of the site: every address in it is a full one, and nothing
// is left that needs the style sheets or the scripts of the site.

/** How many posts a feed holds; readers keep what they fetched earlier. */
export const FEED_LENGTH = 20

export interface FeedItem {
  title: string
  // Full address of the post
  url: string
  // `2026-05-06`
  date: string
  description?: string
  html: string
  // Categories and tags
  terms: Array<string | number>
}

export interface Feed {
  title: string
  description?: string
  // Full address of the home page in the language of the feed
  url: string
  // Full address of the feed itself
  feedUrl: string
  language: string
  items: FeedItem[]
}

// What XML 1.0 cannot carry at all, not even written as a number.
// eslint-disable-next-line no-control-regex
const NOT_XML = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g

/** Takes numbers as well: `tags: [2024]` is one in the file. */
export function escapeXml(text: string | number): string {
  return String(text).replace(NOT_XML, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// The elements a text keeps in a feed. Of any other only the content stays.
const KEPT = new Set([
  'a', 'abbr', 'audio', 'b', 'blockquote', 'br', 'caption', 'cite', 'code', 'dd', 'del', 'details', 'div', 'dl', 'dt', 'em', 'figcaption',
  'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'i', 'img', 'ins', 'kbd', 'li', 'mark', 'ol', 'p', 'pre', 'q', 's', 'small', 'source', 'strong', 'sub',
  'summary', 'sup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'time', 'tr', 'u', 'ul', 'video'
])
const VOID = new Set(['br', 'hr', 'img', 'source'])
const DROPPED = new Set(['script', 'style', 'template', 'noscript', 'object', 'form', 'input', 'button', 'select', 'textarea'])
const ATTRIBUTES = new Set(['alt', 'cite', 'colspan', 'datetime', 'dir', 'height', 'lang', 'rowspan', 'start', 'title', 'width'])

/** An address of a text as a full one; nothing if a feed should not carry it (`javascript:`). */
function fullAddress(address: unknown, base: string, page: string): string | undefined {
  if (typeof address !== 'string' || !address.trim()) return undefined
  const to = address.trim()
  try {
    const url = new URL(to.startsWith('/') ? sitePath(to) : to, to.startsWith('/') ? base : page)
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(url.protocol) ? url.href : undefined
  }
  catch {
    return undefined
  }
}

/** The text of a post as HTML, from the tree Nuxt Content keeps of it (`[tag, attributes, ...children]`). */
export function feedHtml(nodes: unknown, base: string, page: string): string {
  if (!Array.isArray(nodes)) return ''
  return nodes.map((node) => {
    if (typeof node === 'string') return escapeXml(node)
    if (!Array.isArray(node) || typeof node[0] !== 'string') return ''
    const [tag, attributes, ...children] = node as [string, Record<string, unknown> | null, ...unknown[]]
    const props = attributes ?? {}
    if (DROPPED.has(tag)) return ''

    const src = fullAddress(props.src, base, page)
    const name = String(props.alt || props.title || '')
    if (tag === 'img' && src && isAudioAddress(src)) {
      return `<audio controls src="${escapeXml(src)}"></audio> <a href="${escapeXml(src)}">${escapeXml(name || src)}</a>`
    }
    // A player of another site: a feed links to it.
    if (tag === 'iframe') return src ? `<p><a href="${escapeXml(src)}">${escapeXml(name || src)}</a></p>` : ''
    if ((tag === 'img' || tag === 'source') && !src) return ''

    const inside = feedHtml(children, base, page)
    if (tag === 'span' && props.class === CAPTION_CLASS) return `<br><small>${inside}</small>`
    if (!KEPT.has(tag)) return inside

    const written = Object.entries(props).flatMap(([key, value]) => {
      const text = typeof value === 'number' ? String(value) : value
      return ATTRIBUTES.has(key) && typeof text === 'string' ? [` ${key}="${escapeXml(text)}"`] : []
    })
    const href = tag === 'a' ? fullAddress(props.href, base, page) : undefined
    if (href) written.unshift(` href="${escapeXml(href)}"`)
    if (src && ['img', 'audio', 'video', 'source'].includes(tag)) written.unshift(` src="${escapeXml(src)}"`)
    if (tag === 'source' && typeof props.type === 'string') written.push(` type="${escapeXml(props.type)}"`)
    if (tag === 'audio' || tag === 'video') written.push(' controls')
    return VOID.has(tag) ? `<${tag}${written.join('')}>` : `<${tag}${written.join('')}>${inside}</${tag}>`
  }).join('')
}

/** The day of a post as RSS writes it; nothing for a date that is none. */
function feedDate(date: string): string | undefined {
  const day = new Date(date)
  return Number.isNaN(day.getTime()) ? undefined : day.toUTCString()
}

export function feedXml(feed: Feed): string {
  const line = (depth: number, tag: string, text: string | number | undefined, attributes = '') =>
    text ? [`${'  '.repeat(depth)}<${tag}${attributes}>${escapeXml(text)}</${tag}>`] : []
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">',
    '  <channel>',
    ...line(2, 'title', feed.title),
    ...line(2, 'link', feed.url),
    // Required, unlike the tagline of a blog.
    ...line(2, 'description', feed.description || feed.title),
    ...line(2, 'language', feed.language),
    `    <atom:link href="${escapeXml(feed.feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ...feed.items.flatMap(item => [
      '    <item>',
      ...line(3, 'title', item.title),
      ...line(3, 'link', item.url),
      ...line(3, 'guid', item.url),
      ...line(3, 'pubDate', feedDate(item.date)),
      ...item.terms.flatMap(term => line(3, 'category', term)),
      ...line(3, 'description', item.description),
      ...line(3, 'content:encoded', item.html),
      '    </item>'
    ]),
    '  </channel>',
    '</rss>',
    ''
  ].join('\n')
}
