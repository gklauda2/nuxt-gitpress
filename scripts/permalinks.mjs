// The address patterns of a blog, for the importer.
//
// This is `layers/core/shared/utils/permalinks.ts` again in plain JavaScript:
// the importer runs with Node from inside `node_modules`, where Node does not
// read TypeScript. `test/permalinks.test.mjs` runs both against the same
// cases, so that what the importer writes is what the site serves.

export const DEFAULT_PERMALINKS = {
  post: '/%post_id%/%postname%/',
  categoryBase: 'category',
  tagBase: 'tag'
}

const PERMALINK_TOKENS = ['year', 'monthnum', 'day', 'postname', 'post_id']
const TOKEN = /%([a-z_]+)%/g
const LITERAL = /^[a-z0-9_-]*$/i
const BASE = /^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/i

export function permalinkTokens(pattern) {
  return [...pattern.matchAll(TOKEN)].map(match => match[1])
}

/** Why a pattern cannot be used, or nothing if it can. */
export function permalinkProblem(pattern) {
  if (!pattern.startsWith('/')) return 'it does not start with a slash'
  const segments = pattern.replace(/^\/+|\/+$/g, '').split('/')
  if (!segments[0]) return 'it is empty'

  const tokens = permalinkTokens(pattern)
  const unknown = tokens.find(token => !PERMALINK_TOKENS.includes(token))
  if (unknown) return `%${unknown}% is not supported`
  if (new Set(tokens).size !== tokens.length) return 'a part appears twice'
  if (!tokens.includes('postname') && !tokens.includes('post_id')) return 'it names neither %postname% nor %post_id%'

  for (const segment of segments) {
    if (!segment) return 'it has an empty part'
    if (!LITERAL.test(segment.replace(TOKEN, ''))) return `"${segment}" has characters an address part cannot have`
    if (/%%/.test(segment)) return `"${segment}" puts two parts next to each other`
  }
  return undefined
}

/** `category`, `/kategorie/` → the base without slashes; nothing if it is not usable. */
export function cleanBase(base) {
  if (typeof base !== 'string') return undefined
  const trimmed = base.trim().replace(/^\/+|\/+$/g, '')
  return BASE.test(trimmed) ? trimmed.toLowerCase() : undefined
}

/** Address of a post under a pattern; `stem` is its file name without extension. */
export function buildPermalink(pattern, post) {
  const fileName = post.stem.split('/').pop() ?? post.stem
  const match = /^(\d{4})-(\d{2})-(\d{2})-/.exec(fileName) ?? /^(\d{4})-(\d{2})-(\d{2})/.exec(post.date ?? '')
  const parts = {
    year: match?.[1] ?? '0000',
    monthnum: match?.[2] ?? '00',
    day: match?.[3] ?? '00',
    postname: post.slug || fileName.replace(/^\d{4}-\d{2}-\d{2}-/, ''),
    post_id: String(post.postId)
  }
  return pattern.replace(TOKEN, (_all, token) => parts[token] ?? '').replace(/\/*$/, '/')
}

/** The pattern one old address follows, read part by part; nothing if no part names the post. */
export function patternOfSample(sample) {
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
  const used = new Set()

  const parts = segments.map((segment) => {
    const lower = segment.toLowerCase()
    const candidates = [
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

/** The pattern behind the addresses of another blog: the most frequent reading wins. */
export function detectPermalink(samples) {
  const total = samples.length
  if (!total) return { matched: 0, total, reason: 'the export has no published post with an address' }

  const votes = new Map()
  for (const sample of samples) {
    const pattern = patternOfSample(sample)
    if (pattern) votes.set(pattern, (votes.get(pattern) ?? 0) + 1)
  }
  const [pattern, matched] = [...votes].sort((a, b) => b[1] - a[1])[0] ?? []
  if (!pattern || !matched) return { matched: 0, total, reason: 'the addresses name neither the name nor the number of their post' }

  const problem = permalinkProblem(pattern)
  if (problem) return { matched: 0, total, reason: `the addresses follow ${pattern}, which cannot be used: ${problem}` }
  if (matched * 2 < total) return { matched, total, reason: `no pattern fits most addresses (${pattern} fits ${matched} of ${total})` }
  return { pattern, matched, total }
}
