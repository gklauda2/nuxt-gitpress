import { permalinks } from '#build/permalinks.mjs'
import { addressPart } from '../../../../languages.mjs'
import { sitePath } from './filePath'
import { buildPermalink } from './permalinks'

export interface PostRef {
  postId: number
  stem: string
  // Only read for a file without a date in its name (see `permalinkDate`).
  date?: string
  // The name in the address, if the file says one; the file name otherwise.
  slug?: string | null
}

/** `posts/2026-05-06-my-post` → `my-post` */
export function postSlug(stem: string): string {
  const fileName = stem.split('/').pop() ?? stem
  return fileName.replace(/^\d{4}-\d{2}-\d{2}-/, '')
}

// Addresses of the site end in a slash, as in the WordPress scheme: a static
// host serves a page as `<address>/index.html`, and links, canonical address
// and delivered address stay one and the same form.

/**
 * Address of a post. The blog decides its form in `settings.yml`
 * (`permalinks.post`); without a word there it is `/<id>/<slug>/`.
 */
export function postPath(post: PostRef): string {
  return buildPermalink(permalinks.post, post)
}

/**
 * Full address of a page for `rel="canonical"`: the address of the site from
 * the settings plus the path of that page. Without a usable site address
 * there is none.
 */
export function canonicalUrl(siteUrl: string | undefined, path: string): string | undefined {
  const base = siteUrl?.trim().replace(/\/+$/, '')
  if (!base || !/^https?:\/\/[^/\s]+/i.test(base)) return undefined
  return `${base}${sitePath(path.startsWith('/') ? path : `/${path}`)}`
}

/**
 * Address of a picture for sharing (see `modules/share-images.ts`). Services
 * that show a shared link fetch it from outside: without a usable site
 * address there is none.
 */
export function shareImageUrl(siteUrl: string | undefined, name: string | number): string | undefined {
  const base = siteUrl?.trim().replace(/\/+$/, '')
  if (!base || !/^https?:\/\/[^/\s]+/i.test(base)) return undefined
  return `${base}/share/${name}.jpg`
}

/**
 * Address part for categories and tags. Nobody types it by hand as for a post,
 * so names in Japanese, Korean or Thai keep their signs instead of being
 * left without an address.
 */
export function termSlug(name: string): string {
  return addressPart(name, true)
}

export function termPath(kind: 'category' | 'tag', name: string): string {
  return `/${kind === 'category' ? permalinks.categoryBase : permalinks.tagBase}/${termSlug(name)}/`
}

export function listPath(page: number): string {
  return page <= 1 ? '/' : `/page/${page}/`
}

/** Address of a page of a category or a tag; `term` is its name or its slug. */
export function termPagePath(kind: 'category' | 'tag', term: string, page: number): string {
  return page <= 1 ? termPath(kind, term) : `${termPath(kind, term)}page/${page}/`
}

/** Whether two addresses are different pages of one list. */
export function isSameList(one: string, other: string): boolean {
  const list = (path: string) => path.replace(/\/?$/, '/').replace(/\/page\/\d+\/$/, '/')
  return one.replace(/\/$/, '') !== other.replace(/\/$/, '') && list(one) === list(other)
}

/** `"3"` → 3; anything that is not a whole number from `min` → undefined. */
export function pageParam(value: unknown, min = 1): number | undefined {
  const page = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : Number.NaN
  return Number.isInteger(page) && page >= min ? page : undefined
}

// The languages every browser can write a date in. Chrome leaves out many
// that Node knows: the page would be built with the date in Welsh and then
// change it to the language of the browser.
const DATE_LANGUAGES = new Set([
  'af', 'am', 'ar', 'bg', 'bn', 'ca', 'cs', 'da', 'de', 'el', 'en', 'es', 'et', 'fa', 'fi', 'fil', 'fr', 'gu', 'he', 'hi',
  'hr', 'hu', 'id', 'it', 'ja', 'kn', 'ko', 'lt', 'lv', 'ml', 'mr', 'ms', 'nb', 'nl', 'pl', 'pt', 'ro', 'ru', 'sk', 'sl',
  'sr', 'sv', 'sw', 'ta', 'te', 'th', 'tr', 'uk', 'ur', 'vi', 'zh'
])

/** The date in words, in the languages every browser knows; elsewhere as `2026-12-09`. */
export function formatPostDate(date: string, locale = 'en-US'): string {
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return date
  if (!DATE_LANGUAGES.has(locale.toLowerCase().split('-')[0] ?? '')) return parsed.toISOString().slice(0, 10)
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(parsed)
}

interface Sortable {
  postId: number
  date: string
  pinned?: boolean
}

/** Newest first; on the same date the higher number. */
export function sortByDate<T extends Sortable>(posts: T[]): T[] {
  return [...posts].sort((a, b) => b.date.localeCompare(a.date) || b.postId - a.postId)
}

/** Like `sortByDate`, but pinned posts come first. */
export function sortForList<T extends Sortable>(posts: T[]): T[] {
  return sortByDate(posts).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
}

export function pageCount(total: number, perPage: number): number {
  return Math.max(1, Math.ceil(total / perPage))
}

/**
 * The numbers below a list of `count` pages: the first, the last and those
 * around the current one, always about as many, so that the row keeps its
 * width. 0 stands for a gap.
 */
export function pageNumbers(page: number, count: number): number[] {
  const center = Math.max(3, Math.min(page, count - 2))
  const shown = [...new Set([1, center - 1, center, center + 1, count])].filter(number => number >= 1 && number <= count).sort((a, b) => a - b)
  return shown.flatMap((number, index) => {
    const before = shown[index - 1] ?? 0
    // A gap of one page is that page.
    if (number - before === 2) return [number - 1, number]
    return number - before > 2 ? [0, number] : [number]
  })
}

export function pageSlice<T>(items: T[], page: number, perPage: number): T[] {
  return items.slice((page - 1) * perPage, page * perPage)
}
