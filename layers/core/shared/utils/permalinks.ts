// How the addresses of a blog are built. A blog sets them in `settings.yml`:
//
//   permalinks:
//     post: /%year%/%monthnum%/%postname%/
//     categoryBase: category
//     tagBase: tag
//
// The pattern of the posts is written as WordPress writes it, so that a blog
// that moves here keeps the addresses it had. This file has no imports: the
// module that builds the routes, the pages and the tests all use it.

export interface Permalinks {
  /** Pattern of the address of a post, e.g. `/%post_id%/%postname%/`. */
  post: string
  /** First part of the address of a category, without slashes at the ends. */
  categoryBase: string
  /** First part of the address of a tag. */
  tagBase: string
}

export const DEFAULT_PERMALINKS: Permalinks = {
  post: '/%post_id%/%postname%/',
  categoryBase: 'category',
  tagBase: 'tag'
}

export const PERMALINK_TOKENS = ['year', 'monthnum', 'day', 'postname', 'post_id'] as const
export type PermalinkToken = typeof PERMALINK_TOKENS[number]

/** What an address is built from and what it is taken apart into. */
export interface PermalinkParts {
  year?: string
  monthnum?: string
  day?: string
  postname?: string
  post_id?: string
}

/** A post as far as its address needs it. */
export interface PermalinkPost {
  postId: number
  // `posts/2026-05-06-my-post` or `2026-05-06-my-post`.
  stem: string
  // ISO date; used when the file name carries none.
  date?: string
  // The name in the address, if the file says one (`slug:`); the file name otherwise.
  slug?: string | null
}

const TOKEN = /%([a-z_]+)%/g
const LITERAL = /^[a-z0-9_-]*$/i
const BASE = /^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/i

// What a part of an address may look like, as a route and as a check.
const SHAPE: Record<PermalinkToken, string> = {
  year: '\\d{4}',
  monthnum: '\\d{2}',
  day: '\\d{2}',
  postname: '[^/]+',
  post_id: '\\d+'
}

/** The tokens of a pattern in the order they appear. */
export function permalinkTokens(pattern: string): string[] {
  return [...pattern.matchAll(TOKEN)].map(match => match[1] as string)
}

/**
 * Why a pattern cannot be used, or nothing if it can. A usable pattern starts
 * with a slash, uses only the known tokens, each at most once, and names the
 * post by `%postname%` or `%post_id%`.
 */
export function permalinkProblem(pattern: string): string | undefined {
  if (!pattern.startsWith('/')) return 'it does not start with a slash'
  const segments = pattern.replace(/^\/+|\/+$/g, '').split('/')
  if (!segments[0]) return 'it is empty'

  const tokens = permalinkTokens(pattern)
  const unknown = tokens.find(token => !(PERMALINK_TOKENS as readonly string[]).includes(token))
  if (unknown) return `%${unknown}% is not supported`
  if (new Set(tokens).size !== tokens.length) return 'a part appears twice'
  if (!tokens.includes('postname') && !tokens.includes('post_id')) return 'it names neither %postname% nor %post_id%'

  for (const segment of segments) {
    if (!segment) return 'it has an empty part'
    if (!LITERAL.test(segment.replace(TOKEN, ''))) return `"${segment}" has characters an address part cannot have`
    // Two parts right next to each other could not be told apart again.
    if (/%%/.test(segment)) return `"${segment}" puts two parts next to each other`
  }
  return undefined
}

/** `category`, `/kategorie/` → the base without slashes; nothing if it is not usable. */
export function cleanBase(base: unknown): string | undefined {
  if (typeof base !== 'string') return undefined
  const trimmed = base.trim().replace(/^\/+|\/+$/g, '')
  return BASE.test(trimmed) ? trimmed.toLowerCase() : undefined
}

/**
 * The permalinks of a blog from what its settings say. What is missing or
 * unusable falls back to the default, and `problems` says why.
 */
export function resolvePermalinks(input: unknown): { permalinks: Permalinks, problems: string[] } {
  const problems: string[] = []
  const given = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const permalinks = { ...DEFAULT_PERMALINKS }

  if (given.post !== undefined) {
    const pattern = typeof given.post === 'string' ? given.post.trim() : ''
    const problem = pattern ? permalinkProblem(pattern) : 'it is not a text'
    if (problem) problems.push(`permalinks.post "${String(given.post)}" is not used: ${problem}`)
    else permalinks.post = pattern.replace(/\/*$/, '/')
  }

  for (const key of ['categoryBase', 'tagBase'] as const) {
    if (given[key] === undefined) continue
    const base = cleanBase(given[key])
    if (base) permalinks[key] = base
    else problems.push(`permalinks.${key} "${String(given[key])}" is not used: only letters, digits, hyphens and slashes between them`)
  }

  if (permalinks.categoryBase === permalinks.tagBase) {
    problems.push(`permalinks.categoryBase and permalinks.tagBase are both "${permalinks.tagBase}": the defaults are used`)
    permalinks.categoryBase = DEFAULT_PERMALINKS.categoryBase
    permalinks.tagBase = DEFAULT_PERMALINKS.tagBase
  }

  return { permalinks, problems }
}

/** `posts/2026-05-06-my-post` → `my-post` */
function slugOfStem(stem: string): string {
  const fileName = stem.split('/').pop() ?? stem
  return fileName.replace(/^\d{4}-\d{2}-\d{2}-/, '')
}

/**
 * Year, month and day of a post for its address. The file name decides: it
 * does not change when the date in the head of the file is corrected, and an
 * address should not change either. A file without a date in its name falls
 * back to the date of the post.
 */
export function permalinkDate(post: Pick<PermalinkPost, 'stem' | 'date'>): { year: string, monthnum: string, day: string } {
  const fileName = post.stem.split('/').pop() ?? post.stem
  const match = /^(\d{4})-(\d{2})-(\d{2})-/.exec(fileName) ?? /^(\d{4})-(\d{2})-(\d{2})/.exec(post.date ?? '')
  return { year: match?.[1] ?? '0000', monthnum: match?.[2] ?? '00', day: match?.[3] ?? '00' }
}

/** The parts a post puts into its address. */
export function permalinkParts(post: PermalinkPost): Required<PermalinkParts> {
  return { ...permalinkDate(post), postname: post.slug || slugOfStem(post.stem), post_id: String(post.postId) }
}

/** Address of a post under a pattern, with the closing slash every address of the site has. */
export function buildPermalink(pattern: string, post: PermalinkPost): string {
  const parts = permalinkParts(post)
  const path = pattern.replace(TOKEN, (_all, token: PermalinkToken) => parts[token] ?? '')
  return path.replace(/\/*$/, '/')
}

/**
 * The pattern as a route of vue-router: `/%year%/%postname%/` →
 * `/:year(\d{4})/:postname([^/]+)`. The shapes keep a post address from
 * swallowing other addresses of the site.
 */
export function permalinkRoute(pattern: string): string {
  const path = pattern.replace(/\/+$/, '').replace(TOKEN, (_all, token: PermalinkToken) => `:${token}(${SHAPE[token]})`)
  return path || '/'
}

/**
 * An address as the header of a redirect may carry it: letters beyond ASCII
 * (`/category/日本/`) in percent signs. What is written that way stays.
 */
export function redirectTarget(path: string): string {
  return path.replace(/[^\x00-\x7f]+/g, letters => encodeURIComponent(letters))
}

/**
 * True for a pattern whose addresses look like those of the static pages
 * (`/%postname%/`): one free part and nothing else. Posts and pages then
 * share one route, and a page wins where both have the name.
 */
export function sharesPageRoute(pattern: string): boolean {
  return pattern.replace(/^\/+|\/+$/g, '') === '%postname%'
}

/** Whether a post is the one an address names. With a number in the address the number alone decides. */
export function matchesPermalink(pattern: string, parts: PermalinkParts, post: PermalinkPost): boolean {
  const tokens = permalinkTokens(pattern)
  const own = permalinkParts(post)
  if (tokens.includes('post_id')) return parts.post_id === own.post_id
  return tokens.every(token => (parts[token as PermalinkToken] ?? '').toLowerCase() === own[token as PermalinkToken].toLowerCase())
}

/** What is known about a post of another blog: its old address and what it was built from. */
export interface PermalinkSample {
  // Path of the old address, e.g. `/2014/05/my-post/`.
  path: string
  id: string
  // Names the post may carry in its address (as stored, and cleaned up).
  names: string[]
  // `2014-05-28 …`
  date: string
}

/** The pattern one old address follows, read part by part; nothing if no part names the post. */
export function patternOfSample(sample: PermalinkSample): string | undefined {
  let path = sample.path
  try {
    path = decodeURIComponent(path)
  }
  catch {
    // Kept as it is.
  }
  const segments = path.replace(/^\/+|\/+$/g, '').split('/')
  if (!segments[0]) return undefined

  const [, year, monthnum, day] = /^(\d{4})-(\d{2})-(\d{2})/.exec(sample.date) ?? []
  const names = new Set(sample.names.filter(Boolean).map(name => name.toLowerCase()))
  const used = new Set<string>()

  const parts = segments.map((segment) => {
    const lower = segment.toLowerCase()
    const candidates: Array<[PermalinkToken, boolean]> = [
      ['postname', names.has(lower)],
      ['year', segment === year],
      ['monthnum', segment === monthnum],
      ['day', segment === day],
      ['post_id', segment === sample.id]
    ]
    // Left to right: of two equal numbers (the 3rd of March) the first is the month.
    const token = candidates.find(([name, fits]) => fits && !used.has(name))?.[0]
    if (!token) return segment
    used.add(token)
    return `%${token}%`
  })

  if (!used.has('postname') && !used.has('post_id')) return undefined
  return `/${parts.join('/')}/`
}

export interface DetectedPermalink {
  // The pattern most of the old addresses follow; nothing if there is none that can be used.
  pattern?: string
  // How many of the samples the pattern reproduces.
  matched: number
  total: number
  // Why no pattern was found.
  reason?: string
}

/**
 * The pattern behind the addresses of another blog. Every address is read on
 * its own and the most frequent reading wins: one post whose number happens
 * to equal its year does not mislead the rest.
 */
export function detectPermalink(samples: PermalinkSample[]): DetectedPermalink {
  const total = samples.length
  if (!total) return { matched: 0, total, reason: 'the export has no published post with an address' }

  const votes = new Map<string, number>()
  for (const sample of samples) {
    const pattern = patternOfSample(sample)
    if (pattern) votes.set(pattern, (votes.get(pattern) ?? 0) + 1)
  }
  const [pattern, matched] = [...votes].sort((a, b) => b[1] - a[1])[0] ?? []
  if (!pattern || !matched) return { matched: 0, total, reason: 'the addresses name neither the name nor the number of their post' }

  const problem = permalinkProblem(pattern)
  if (problem) return { matched: 0, total, reason: `the addresses follow ${pattern}, which cannot be used: ${problem}` }
  // A pattern that only a minority follows is a coincidence, not a scheme.
  if (matched * 2 < total) return { matched, total, reason: `no pattern fits most addresses (${pattern} fits ${matched} of ${total})` }
  return { pattern, matched, total }
}
