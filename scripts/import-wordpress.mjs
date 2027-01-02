// Imports a WordPress blog into the blog of the current folder.
//
//   plainpress import <export.xml> [--uploads <folder>] [--fetch] [--keep-originals]
//                   [--dry-run] [--media-only] [--minutes <number>]
//                   [--megabytes <number>] [--result <file>] [--record <file>]
//                   [--permalink <pattern>] [--category-base <word>] [--tag-base <word>]
//
// (`bin/plainpress.mjs` passes the folder of the blog as the first argument.)
//
// <export.xml> is the file WordPress writes under "Tools → Export → All
// content" (WXR). <folder> is a copy of `wp-content/uploads` of the old blog.
// `--fetch` gets the files that are not in such a folder from the old blog
// itself, which has to be online for that: one after the other, each deleted
// again once it is converted.
//
// What is written, all in the folder of the blog:
//
// - content/posts/YYYY-MM-DD-slug.md and content/pages/slug.md, the text as
//   Markdown. A post keeps its number. Drafts, private and scheduled entries
//   become drafts.
// - content/settings.yml: how the old blog built its addresses
//   (`permalinks`), so that they stay the same. The pattern of the posts is
//   read from the addresses in the export, the words for categories and tags
//   from links in the texts; the three flags say it where that fails. A
//   pattern the software cannot keep falls back to `/<id>/<slug>/`.
// - content/redirects.yml: every old address that changed all the same
//   (a post that did not follow the pattern, a category with another name in
//   its address), with where it is now.
// - content/categories.yml: the categories with their tree; what the file
//   already holds stays.
// - public/uploads/<year>/<month>/: every file of the media library. JPEG,
//   PNG and WebP are converted to AVIF and get the narrower versions the
//   pages load (`photo.480.avif`, …), as an upload in the administration
//   does. `--keep-originals` leaves the files in their own format and only
//   adds the narrower versions. Everything else is copied as it is.
// - .data/import-report.txt: what was skipped, missing or left as it was.
//
// Nothing that exists is overwritten: a second run skips the posts, pages
// and files of the first, so an interrupted run can simply be started again.
// `--dry-run` writes nothing and only prints the summary.
//
// A large media library goes in portions: `--media-only` leaves out everything
// but the files, `--minutes` begins no new file after that time and
// `--megabytes` none after that much was written, and `--result` writes the
// numbers of the run into a file, among them how many files are left
// (`scripts/import-github.mjs` works that way). `--record` names the file such
// a run goes on from; without it `.data/import-files.json` tells a later run
// which files are here, but what was missing is looked for again.
//
// Not taken over: comments, users, menus, widgets and the settings of the
// theme. Shortcodes of plugins stay in the text as they are, except
// `[caption]` and `[gallery]`.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { decodeHTML } from 'entities'
import { XMLParser } from 'fast-xml-parser'
import { fromParse5 } from 'hast-util-from-parse5'
import { addressPart } from '../languages.mjs'
import { toMdast } from 'hast-util-to-mdast'
import { toString as hastText } from 'hast-util-to-string'
import { gfmToMarkdown } from 'mdast-util-gfm'
import { toMarkdown } from 'mdast-util-to-markdown'
import { parse as parseHtml } from 'parse5'
import sharp from 'sharp'
import { parse as parseYaml, parseDocument, stringify as stringifyYaml } from 'yaml'
import { FetchError, answers, fetchFile } from './fetch-file.mjs'
import { isActiveDrawing, isActiveName, isSameFile, openRecord } from './import-files.mjs'
import { DEFAULT_PERMALINKS, buildPermalink, cleanBase, detectPermalink, permalinkProblem } from './permalinks.mjs'

// The same values as the upload of the administration uses
// (`layers/editor/shared/utils/mediaFile.ts`, `app/utils/imagePrepare.ts`).
const MEDIA_STEPS = [480, 960, 1600]
const AVIF_QUALITY = 60
// Measured on photos of an old blog: 4 takes eight times as long for files of
// the same size that hardly look better.
const AVIF_EFFORT = 2
const CONVERTIBLE = /\.(jpe?g|png|webp)$/i

// --- Arguments ---------------------------------------------------------------

const argv = process.argv.slice(2)
const flags = new Set(argv.filter(arg => arg.startsWith('--')))
const valueOf = (flag) => {
  const index = argv.indexOf(flag)
  return index === -1 ? undefined : argv[index + 1]
}
const VALUE_FLAGS = new Set(['--uploads', '--permalink', '--category-base', '--tag-base', '--minutes', '--megabytes', '--result', '--record', '--patience'])
const uploadsDir = valueOf('--uploads')
const positional = argv.filter((arg, index) => !arg.startsWith('--') && !VALUE_FLAGS.has(argv[index - 1]))
const [siteDir, exportFile] = positional
const keepOriginals = flags.has('--keep-originals')
const dryRun = flags.has('--dry-run')
const fetching = flags.has('--fetch')
const mediaOnly = flags.has('--media-only')
const resultFile = valueOf('--result')
const goingOn = flags.has('--record')
const patience = Number(valueOf('--patience') ?? 60) * 1000
const minutes = valueOf('--minutes') === undefined ? Infinity : Number(valueOf('--minutes'))
const megabytes = valueOf('--megabytes') === undefined ? Infinity : Number(valueOf('--megabytes'))
const started = Date.now()
let written = 0
const portionIsFull = () => Date.now() - started > minutes * 60_000 || written > megabytes * 1e6

function fail(message) {
  console.error(message)
  process.exit(1)
}

if (!siteDir || !exportFile) fail('Usage: plainpress import <export.xml> [--uploads <folder>] [--fetch] [--keep-originals] [--dry-run] [--media-only] [--minutes <number>] [--megabytes <number>] [--result <file>] [--record <file>] [--permalink <pattern>] [--category-base <word>] [--tag-base <word>]')
if (!existsSync(join(siteDir, 'nuxt.config.ts'))) fail(`No blog in ${siteDir}: nuxt.config.ts is missing.`)
if (!existsSync(exportFile)) fail(`No export file at ${exportFile}.`)
if (uploadsDir && !existsSync(uploadsDir)) fail(`No folder at ${uploadsDir}.`)
if (!(minutes > 0)) fail('--minutes needs a number.')
if (!(megabytes > 0)) fail('--megabytes needs a number.')

// --- Reading the export ------------------------------------------------------

const LISTS = new Set(['item', 'category', 'wp:postmeta', 'wp:category', 'wp:tag'])
const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  textNodeName: '#text',
  parseTagValue: false,
  parseAttributeValue: false,
  trimValues: false,
  isArray: name => LISTS.has(name)
})

/** Text of an element, whether it came with attributes or without. */
function text(value) {
  if (value === undefined || value === null) return ''
  if (typeof value === 'object') return String(value['#text'] ?? '')
  return String(value)
}

const channel = parser.parse(readFileSync(exportFile, 'utf8'))?.rss?.channel
if (!channel) fail('The file is not a WordPress export: it has no <rss><channel>.')

const items = (channel.item ?? []).map((item) => {
  const meta = new Map()
  for (const entry of item['wp:postmeta'] ?? []) meta.set(text(entry['wp:meta_key']), text(entry['wp:meta_value']))
  return {
    id: text(item['wp:post_id']).trim(),
    type: text(item['wp:post_type']).trim(),
    status: text(item['wp:status']).trim(),
    title: text(item.title),
    link: text(item.link).trim(),
    name: text(item['wp:post_name']).trim(),
    date: text(item['wp:post_date']).trim(),
    parent: text(item['wp:post_parent']).trim(),
    order: Number(text(item['wp:menu_order'])) || 0,
    sticky: text(item['wp:is_sticky']).trim() === '1',
    // WordPress shows such a post only to those who know the password.
    locked: text(item['wp:post_password']).trim() !== '',
    content: text(item['content:encoded']),
    excerpt: text(item['excerpt:encoded']),
    attachmentUrl: text(item['wp:attachment_url']).trim(),
    terms: (item.category ?? []).map(term => ({ kind: term['@domain'], slug: pathKey(term['@nicename'] ?? ''), name: text(term).trim() })),
    meta
  }
})

const byId = new Map(items.map(item => [item.id, item]))
// Stored path of an upload by the number of its entry, filled below.
const pathById = new Map()

// Addresses of the old blog: with and without `www`, whatever the export names.
const siteHosts = new Set()
for (const address of [text(channel['wp:base_site_url']), text(channel['wp:base_blog_url']), text(channel.link)]) {
  try {
    const host = new URL(address.trim()).host
    siteHosts.add(host.replace(/^www\./, ''))
  }
  catch {
    // An export without that address.
  }
}
const isOwnHost = host => siteHosts.has(host.replace(/^www\./, ''))
const oldBase = `https://${[...siteHosts][0] ?? 'localhost'}/`

const PUBLISHED = new Set(['publish'])
const DRAFT = new Set(['draft', 'private', 'pending', 'future'])
// A static site cannot ask for a password: what had one becomes a draft
// rather than readable for everyone.
for (const item of items) {
  if (item.locked && PUBLISHED.has(item.status)) item.status = 'private'
}

const report = []
const note = line => report.push(line)

// --- Addresses ---------------------------------------------------------------

/** Lower case, ASCII, hyphens: the form of file names and of the addresses of posts and pages. */
function cleanSlug(raw) {
  let slug = raw
  try {
    slug = decodeURIComponent(raw)
  }
  catch {
    // Not percent-encoded after all.
  }
  return addressPart(slug)
}

/** The address of a category or a tag, like `termSlug` of the site; empty for a name without a letter. */
function termAddress(base, name) {
  const slug = addressPart(name, true)
  return slug && `/${base}/${slug}/`
}

const entries = items.filter(item => (item.type === 'post' || item.type === 'page') && (PUBLISHED.has(item.status) || DRAFT.has(item.status)))

const slugOf = new Map()
for (const item of entries) slugOf.set(item.id, cleanSlug(item.name) || cleanSlug(decodeHTML(item.title)) || `${item.type}-${item.id}`)

// File name of every post, decided before anything is written: the address
// of a post is built from it.
const today = new Date().toISOString().slice(0, 10)
const stemOf = new Map()
{
  const names = new Set()
  for (const item of entries.filter(entry => entry.type === 'post').sort((a, b) => a.date.localeCompare(b.date) || Number(a.id) - Number(b.id))) {
    // A draft that was never scheduled has no date yet.
    const date = /^\d{4}-\d{2}-\d{2}/.test(item.date) && !item.date.startsWith('0000') ? item.date.slice(0, 10) : today
    let name = `${date}-${slugOf.get(item.id)}`
    if (names.has(name)) name = `${name}-${item.id}`
    names.add(name)
    stemOf.set(item.id, name)
  }
}

const postsDir = join(siteDir, 'content', 'posts')
const pagesDir = join(siteDir, 'content', 'pages')

// The number of every post on this blog: its old one, unless another post has
// it already (the example a new blog begins with, for one).
const numberOf = new Map()
{
  const present = new Map()
  let names = []
  try {
    names = readdirSync(postsDir).filter(name => name.endsWith('.md'))
  }
  catch {
    // No posts yet.
  }
  for (const name of names) {
    const head = readFileSync(join(postsDir, name), 'utf8').split(/^---\s*$/m)[1] ?? ''
    const id = /^postId:\s*(\d+)\s*$/m.exec(head)?.[1]
    if (id) present.set(id, { name, date: /^date:\s*["']?(\d{4}-\d{2}-\d{2})/m.exec(head)?.[1] })
  }
  const posts = entries.filter(entry => entry.type === 'post')
  let highest = Math.max(0, ...[...present.keys()].map(Number), ...posts.map(item => Number(item.id)))
  const byName = new Map([...present].map(([id, { name }]) => [name, id]))
  for (const item of posts) {
    const name = `${stemOf.get(item.id)}.md`
    const holder = present.get(item.id)
    // An earlier run brought it: it keeps the number it got then.
    if (byName.has(name)) numberOf.set(item.id, byName.get(name))
    // Free, or the same post under a name it was given since.
    else if (!holder || holder.date === stemOf.get(item.id).slice(0, 10)) numberOf.set(item.id, item.id)
    else numberOf.set(item.id, String(++highest))
  }
}

/** Path of an address of the old blog; nothing for one that is not a plain path (`?p=12`). */
function oldPathname(link) {
  try {
    const url = new URL(link)
    return url.search ? undefined : url.pathname
  }
  catch {
    return undefined
  }
}

// What the blog says about its addresses already: a second run keeps to it.
const settingsFile = join(siteDir, 'content', 'settings.yml')
let storedPermalinks = {}
try {
  storedPermalinks = parseYaml(readFileSync(settingsFile, 'utf8'))?.permalinks ?? {}
}
catch {
  // No settings yet, or not readable: nothing is known.
}

// The pattern of the post addresses: what the call says, else what the blog
// has settled on, else what the addresses in the export follow.
const publishedPosts = entries.filter(item => item.type === 'post' && PUBLISHED.has(item.status))
const permalinkSamples = publishedPosts.flatMap((item) => {
  const path = oldPathname(item.link)
  return path ? [{ path, id: item.id, names: [item.name, slugOf.get(item.id)], date: item.date }] : []
})

let postPattern = DEFAULT_PERMALINKS.post
let postPatternFrom = 'the default'
if (valueOf('--permalink')) {
  const problem = permalinkProblem(valueOf('--permalink'))
  if (problem) fail(`--permalink ${valueOf('--permalink')} cannot be used: ${problem}.`)
  postPattern = valueOf('--permalink')
  postPatternFrom = 'as given'
}
else if (typeof storedPermalinks.post === 'string' && !permalinkProblem(storedPermalinks.post)) {
  postPattern = storedPermalinks.post
  postPatternFrom = 'from settings.yml'
}
else {
  const found = detectPermalink(permalinkSamples)
  if (found.pattern) {
    postPattern = found.pattern
    postPatternFrom = `read from the export, fits ${found.matched} of ${found.total} posts`
  }
  else {
    postPatternFrom = `the default: ${found.reason}`
  }
}
postPattern = postPattern.replace(/\/*$/, '/')

const newPath = item => item.type === 'page'
  ? `/${slugOf.get(item.id)}/`
  : buildPermalink(postPattern, { postId: Number(numberOf.get(item.id)), stem: stemOf.get(item.id) })

/** `/2014/05/My-Post/` → `2014/05/my-post`: how an old address is looked up. */
function pathKey(pathname) {
  let path = pathname
  try {
    path = decodeURIComponent(pathname)
  }
  catch {
    // Kept as it is.
  }
  return path.replace(/^\/+|\/+$/g, '').toLowerCase()
}

// Old address of every published post and page, taken from the export itself:
// the importer does not have to know the permalink scheme of the blog.
const pathOf = new Map()
for (const item of entries) {
  if (!PUBLISHED.has(item.status) || !item.link) continue
  try {
    const url = new URL(item.link)
    const key = pathKey(url.pathname)
    if (key && !url.search) pathOf.set(key, newPath(item))
  }
  catch {
    // An entry without a usable address.
  }
}

// By the name in the old address, which the export writes in percent signs
// if it is not in Latin letters (`pathKey` takes them away).
const categoryNames = new Map()
const tagNames = new Map()
const categoryTree = []
for (const category of channel['wp:category'] ?? []) {
  const slug = pathKey(text(category['wp:category_nicename']).trim())
  const name = decodeHTML(text(category['wp:cat_name'])).trim()
  if (!slug || !name) continue
  categoryNames.set(slug, name)
  categoryTree.push({ slug, name, parent: pathKey(text(category['wp:category_parent']).trim()) })
}
for (const tag of channel['wp:tag'] ?? []) {
  const slug = pathKey(text(tag['wp:tag_slug']).trim())
  const name = decodeHTML(text(tag['wp:tag_name'])).trim()
  if (slug && name) tagNames.set(slug, name)
}
for (const item of entries) {
  for (const term of item.terms) {
    if (term.kind === 'category' && term.slug && !categoryNames.has(term.slug)) categoryNames.set(term.slug, decodeHTML(term.name))
    if (term.kind === 'post_tag' && term.slug && !tagNames.has(term.slug)) tagNames.set(term.slug, decodeHTML(term.name))
  }
}

// The word the old blog listed its categories and its tags under. The export
// does not say it, but the texts do wherever they link to a category or a
// tag: the part of such an address in front of the name is that word.
const HREF = /href\s*=\s*["']([^"']+)["']/gi

function linkedPaths() {
  const paths = []
  const take = (address) => {
    let url
    try {
      url = new URL(decodeHTML(address), oldBase)
    }
    catch {
      return
    }
    if (!isOwnHost(url.host) || url.search) return
    const key = pathKey(url.pathname)
    if (key && !pathOf.has(key)) paths.push(key.split('/'))
  }
  for (const item of items) {
    for (const match of item.content.matchAll(HREF)) take(match[1])
    // A menu entry with an address typed in by hand.
    if (item.meta.get('_menu_item_url')) take(item.meta.get('_menu_item_url'))
  }
  return paths
}

/** The most frequent beginning of the linked addresses that end in a known name. */
function baseVotes(paths, isName, nested) {
  const votes = new Map()
  for (const segments of paths) {
    let end = segments.length
    if (!isName(segments[end - 1])) continue
    end--
    // A category below another carries the names of both.
    while (nested && end > 1 && isName(segments[end - 1])) end--
    const base = segments.slice(0, end).join('/')
    if (end < 1 || end > 2 || !cleanBase(base)) continue
    votes.set(base, (votes.get(base) ?? 0) + 1)
  }
  return [...votes].sort((a, b) => b[1] - a[1])[0] ?? []
}

function decideBase(flag, stored, [found, votes], fallback) {
  if (valueOf(flag)) {
    if (!cleanBase(valueOf(flag))) fail(`${flag} ${valueOf(flag)} cannot be used: only letters, digits, hyphens and slashes between them.`)
    return { base: cleanBase(valueOf(flag)), from: 'as given', votes: Infinity }
  }
  if (cleanBase(stored)) return { base: cleanBase(stored), from: 'from settings.yml', votes: Infinity }
  if (found) return { base: found, from: `read from ${votes} links in the texts`, votes }
  return { base: fallback, from: `the default of WordPress: no text links to one, name it with ${flag} if the old blog used another word`, votes: 0 }
}

const linked = linkedPaths()
let categoryBaseOf = decideBase('--category-base', storedPermalinks.categoryBase, baseVotes(linked, name => categoryNames.has(name), true), DEFAULT_PERMALINKS.categoryBase)
let tagBaseOf = decideBase('--tag-base', storedPermalinks.tagBase, baseVotes(linked, name => tagNames.has(name), false), DEFAULT_PERMALINKS.tagBase)
// A name that is both a category and a tag votes for both: the fewer votes give way.
if (categoryBaseOf.base === tagBaseOf.base) {
  if (categoryBaseOf.votes >= tagBaseOf.votes) tagBaseOf = { base: DEFAULT_PERMALINKS.tagBase, from: 'the default of WordPress', votes: 0 }
  else categoryBaseOf = { base: DEFAULT_PERMALINKS.categoryBase, from: 'the default of WordPress', votes: 0 }
}
if (categoryBaseOf.base === tagBaseOf.base) fail('Categories and tags cannot be listed under the same word: name two with --category-base and --tag-base.')
const categoryBase = categoryBaseOf.base
const tagBase = tagBaseOf.base

// --- Media library -----------------------------------------------------------

/** `2014/05/photo.jpg` from the address or the stored path of an upload; nothing for a path that leaves the folder. */
function uploadPath(raw) {
  let path = raw.replace(/\\/g, '/')
  const marker = /\/(?:wp-content\/uploads|wp-content\/blogs\.dir\/\d+\/files|files)\//.exec(path)
  if (marker) path = path.slice(marker.index + marker[0].length)
  path = path.replace(/^\/+/, '')
  if (!path || path.split('/').some(part => part === '..' || part === '.' || !part)) return undefined
  return path
}

const attachments = items.filter(item => item.type === 'attachment')

/** Host and path of a file, whatever stands around them; also of a copy handed out by the image service of WordPress. */
function fileKey(address) {
  try {
    let url = new URL(address, oldBase)
    if (/^i\d\.wp\.com$/.test(url.host)) url = new URL(`https:/${url.pathname}`)
    return { key: `${url.host.replace(/^www\./, '')}${decodeURIComponent(url.pathname)}`, host: url.host, pathname: url.pathname, href: url.href }
  }
  catch {
    return undefined
  }
}

/** Path of an upload from its address; WordPress.com and many file hosts leave out `wp-content/uploads`. */
function pathOfAttachment(address) {
  const path = uploadPathOfUrl(address)
  if (path) return path
  try {
    const { pathname } = new URL(address, oldBase)
    return uploadPath(decodeURIComponent(/\/\d{4}\/\d{2}\/[^/]+$/.exec(pathname)?.[0] ?? pathname))
  }
  catch {
    return undefined
  }
}
// Stored path of every upload → its entry.
const originals = new Map()
const pathByAddress = new Map()
for (const item of attachments) {
  const path = uploadPath(item.meta.get('_wp_attached_file') || '') ?? (item.attachmentUrl ? pathOfAttachment(item.attachmentUrl) : undefined)
  if (path && !originals.has(path)) {
    originals.set(path, item)
    pathById.set(item.id, path)
    const known = item.attachmentUrl && fileKey(item.attachmentUrl)
    if (known) pathByAddress.set(known.key, path)
  }
  else if (!path) note(`NO FILE NAMED for the entry ${item.id} of the media library`)
}

function uploadPathOfUrl(address) {
  try {
    const url = new URL(address, oldBase)
    if (!/\/(?:wp-content\/uploads|wp-content\/blogs\.dir\/\d+\/files|files)\//.test(url.pathname)) return undefined
    return uploadPath(decodeURIComponent(url.pathname))
  }
  catch {
    return undefined
  }
}

const listings = new Map()
function filesIn(folder) {
  if (!listings.has(folder)) {
    let names = []
    try {
      names = readdirSync(folder)
    }
    catch {
      // The folder is not part of the copy.
    }
    listings.set(folder, names)
  }
  return listings.get(folder)
}

/**
 * The file an upload is read from. WordPress keeps scaled copies next to an
 * original (`photo-300x200.jpg`); if only those are left, the widest stands in.
 */
function sourceOf(path) {
  if (!uploadsDir) return undefined
  const file = join(uploadsDir, ...path.split('/'))
  if (existsSync(file)) return { file, scaled: false }
  const folder = dirname(file)
  const match = /^(.*)\.([a-z0-9]+)$/i.exec(path.split('/').pop())
  if (!match) return undefined
  const copies = filesIn(folder)
    .map((name) => {
      const size = new RegExp(`^${match[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-(\\d+)x(\\d+)\\.${match[2]}$`, 'i').exec(name)
      return size ? { name, width: Number(size[1]) } : undefined
    })
    .filter(Boolean)
    .sort((a, b) => b.width - a.width)
  return copies.length ? { file: join(folder, copies[0].name), scaled: true } : undefined
}

// One job per file of the media library: where it is read from and where it goes.
const jobs = new Map()
const taken = new Set()
const missingMedia = new Set()

/**
 * What a name takes up: an image also the names of its narrower versions
 * (`photo.480.avif`), whatever format it has itself.
 */
const namesOf = target => /\.(?:jpe?g|png|webp|avif)$/i.test(target) ? [target, target.replace(/\.[a-z0-9]+$/i, '')] : [target]
const isTaken = target => namesOf(target).some(name => taken.has(name))
function reserve(target) {
  for (const name of namesOf(target)) taken.add(name)
}

const record = openRecord(valueOf('--record') ?? join(siteDir, '.data', 'import-files.json'), (text(channel.link).trim() || oldBase).replace(/^https?:\/\/(?:www\.)?/, '').replace(/\/+$/, ''))
// Files handed out by the old blog just now; of an earlier import they may be gone by right.
if (!goingOn) record.good = []
if (goingOn) {
  for (const [path, { missing }] of Object.entries(record.files)) if (missing) note(`NOT FETCHED ${path}: ${missing}`)
}
for (const { target } of Object.values(record.files)) if (target) reserve(target)

/** Where the old blog has an upload; `address` is how a text calls it. */
function onlineSource(path, item, address) {
  if (!fetching) return undefined
  const candidates = [item?.attachmentUrl, address, `${oldBase}wp-content/uploads/${path.split('/').map(encodeURIComponent).join('/')}`]
  for (const candidate of candidates) {
    if (candidate && URL.canParse(candidate) && /^https?:$/.test(new URL(candidate).protocol)) return { address: candidate, scaled: false }
  }
  return undefined
}

function plan(path, item, address) {
  if (jobs.has(path)) return jobs.get(path)
  const local = sourceOf(path)
  // The original online is worth more than a scaled copy in the folder.
  const source = (local?.scaled ? onlineSource(path, item, address) : undefined) ?? local ?? onlineSource(path, item, address)
  if (!source) {
    missingMedia.add(path)
    jobs.set(path, undefined)
    return undefined
  }
  const parts = path.split('/')
  const fileName = parts.pop()
  const dated = /^\d{4}$/.test(parts[0] ?? '') && /^\d{2}$/.test(parts[1] ?? '')
  const date = /^(\d{4})-(\d{2})/.exec(item?.date ?? '')
  const folder = dated ? `${parts[0]}/${parts[1]}` : date ? `${date[1]}/${date[2]}` : 'imported'
  const extension = /\.([a-z0-9]+)$/i.exec(fileName)?.[1].toLowerCase() ?? ''
  const convert = CONVERTIBLE.test(fileName)
  const base = cleanSlug(fileName.replace(/\.[a-z0-9]+$/i, '')).slice(0, 80) || 'file'
  const job = { path, source: source.file, address: source.address, scaled: source.scaled, standIn: source.address ? local?.file : undefined, folder, base, extension, convert }
  jobs.set(path, job)

  const before = record.files[path]
  if (before?.target && existsSync(fileOfTarget(before.target))) {
    job.target = before.target
    job.done = true
    mediaCount.existing++
  }
  else if (isActiveName(fileName)) {
    job.done = job.missing = true
    missingMedia.add(path)
    note(`NOT TAKEN OVER ${path}: a browser would run it as a page of this blog`)
  }
  else if (goingOn && before?.missing) {
    job.done = job.missing = true
    missingMedia.add(path)
  }
  else {
    job.tries = before?.tries ?? 0
    // Reserved in the order of the plan, so that a run without a record gives the same names.
    job.count = 1
    while (isTaken(nameOf(job))) job.count++
    job.target = nameOf(job)
    reserve(job.target)
  }
  if (!originals.has(path) && !record.texts.some(entry => entry.path === path)) record.texts.push({ path, address: source.address })
  return job
}

/** Where a file goes: a second one of the same name gets a number. */
function nameOf(job, extension = job.convert && !keepOriginals ? 'avif' : job.extension) {
  const name = job.count > 1 ? `${job.base}-${job.count}` : job.base
  return `${job.folder}/${name}${extension ? `.${extension}` : ''}`
}

const publicUploads = join(siteDir, 'public', 'uploads')
const fileOfTarget = target => join(publicUploads, ...target.split('/'))
const stepTarget = (target, width) => target.replace(/\.[a-z0-9]+$/i, `.${width}.avif`)

const mediaCount = { converted: 0, copied: 0, existing: 0, failed: 0, steps: 0 }

// Sorted, so that the same file gets the same name in every run.
for (const path of [...originals.keys()].sort()) plan(path, originals.get(path))
if (goingOn) for (const { path, address } of [...record.texts]) plan(path, undefined, address)

const WORKERS = Math.max(1, Math.min(4, availableParallelism()))
let offline = false
let downloads

// Whether the old blog is there and hands out files. A server that refuses
// after a thousand files, or is switched off meanwhile, must not make the
// others count as gone: the texts would point at the old blog for good.
const TROUBLE_LIMIT = 20
let refusals = 0
let fetched = 0
// Counted as gone since a file was last handed out: not for sure, if the server turns out to be ill.
let doubted = []
let lastFetched = 0
let inVain = 0
let checking
let fileNumber = 0

const freshAddress = address => address.includes('?') ? address : `${address}?${Date.now()}`

function oldBlogIsThere() {
  checking ??= (async () => {
    // A file that was handed out before has to be handed out still. Without one the blog itself has to answer.
    const probe = async () => {
      if (!record.good.length) return inVain < TROUBLE_LIMIT && answers(text(channel.link).trim() || oldBase, true)
      for (const address of record.good) {
        // A cache in front of the server would go on handing out what it knows.
        if (await answers(record.plain ? address : freshAddress(address))) return true
      }
      return false
    }
    for (const factor of [0, 1, 3, 5]) {
      if (factor) {
        console.log(`The old blog does not hand out files. Waiting ${patience * factor / 1000} s …`)
        await new Promise(resolve => setTimeout(resolve, patience * factor))
      }
      if (await probe()) return true
    }
    return false
  })().finally(() => { checking = undefined })
  return checking
}

/** Gets the file of a job from the old blog; `false` if it does not have it, or not now. */
async function download(job) {
  downloads ??= mkdtempSync(join(tmpdir(), 'gitpress-import-'))
  const file = join(downloads, `${fileNumber++}`)
  const begun = Date.now()
  try {
    await fetchFile(job.address, file)
    record.good = [job.address, ...record.good].slice(0, 3)
    // Some servers refuse an address with something behind it that they do not know.
    if (!fetched++) record.plain = !await answers(freshAddress(job.address))
    lastFetched = Date.now()
    inVain = refusals = 0
    // This file was asked for before the others failed: it does not speak for them.
    doubted = doubted.filter(({ at }) => at > begun)
    job.source = file
    return true
  }
  catch (error) {
    rmSync(file, { force: true })
    if (!(error instanceof FetchError)) throw error
    inVain++
    // One that is not found is gone. Many in a row look like a server that knows nothing any more.
    const doubtful = !error.gone || (record.good.length && inVain % TROUBLE_LIMIT === 0)
    if (doubtful && lastFetched <= begun && !await oldBlogIsThere()) giveUp()
    if (offline) return false
    job.tries++
    if (!error.gone && job.tries < 2) {
      record.files[job.path] = { tries: job.tries }
      // Refused one after the other, though the server is there: it has had
      // enough. If a later run gets nothing but refusals from the start, it is the files.
      const refused = [401, 403, 429].includes(error.status) || error.status >= 500
      if (refused && ++refusals >= TROUBLE_LIMIT && (fetched || !record.paused)) {
        record.paused = true
        giveUp()
      }
      return false
    }
    if (job.standIn) {
      job.source = job.standIn
      job.address = undefined
      job.scaled = true
      return true
    }
    doubted.push({ job, at: Date.now() })
    job.done = job.missing = true
    missingMedia.add(job.path)
    record.files[job.path] = { missing: error.message }
    if (error.status !== 404) note(`NOT FETCHED ${job.path}: ${error.message}`)
    return false
  }
}

/** The old blog hands out nothing any more. What seemed to be gone meanwhile is looked for again next time. */
function giveUp() {
  offline = true
  for (const { job } of doubted) {
    job.done = job.missing = false
    missingMedia.delete(job.path)
    delete record.files[job.path]
  }
  doubted = []
}

async function writeMedia(job) {
  if (job.done) return
  if (job.address && !await download(job)) return
  try {
    if (job.extension === 'svg' && isActiveDrawing(job.source)) {
      job.done = job.missing = true
      missingMedia.add(job.path)
      record.files[job.path] = { missing: 'a drawing with a script in it' }
      note(`NOT TAKEN OVER ${job.path}: a drawing with a script in it`)
      return
    }
    await place(job)
    record.files[job.path] = { target: job.target }
    job.done = true
  }
  finally {
    if (job.address) rmSync(job.source, { force: true })
  }
}

/**
 * Finds the place of a file. What lies there already is either this very file
 * (an earlier run without a record) or another one, which stays; then the
 * next number is tried.
 */
async function place(job) {
  for (;;) {
    const converted = nameOf(job)
    const plain = nameOf(job, job.extension)
    const stem = converted.replace(/\.[a-z0-9]+$/i, '')
    const others = job.convert ? ['avif', 'jpg', 'jpeg', 'png', 'webp'].map(extension => `${stem}.${extension}`) : []
    const present = [...new Set([converted, plain, ...others])].filter(target => existsSync(fileOfTarget(target)))
    if (!present.length) {
      mkdirSync(dirname(fileOfTarget(converted)), { recursive: true })
      job.target = converted
      job.fallback = plain
      return storeMedia(job, fileOfTarget(converted))
    }
    for (const target of present) {
      if (await isSameFile(job.source, fileOfTarget(target), job.convert)) {
        job.target = target
        mediaCount.existing++
        return
      }
    }
    do job.count++
    while (isTaken(nameOf(job)))
    reserve(nameOf(job))
  }
}

/** Written beside its place and moved there whole: a run that is cut off leaves no half file that a later one takes for done. */
async function placeWhole(target, writeTo) {
  await writeTo(`${target}.part`)
  written += statSync(`${target}.part`).size
  renameSync(`${target}.part`, target)
}
const placeCopy = (source, target) => placeWhole(target, part => copyFileSync(source, part))

async function storeMedia(job, target) {
  if (!job.convert) {
    await placeCopy(job.source, target)
    mediaCount.copied++
    return
  }
  try {
    // From memory: Windows does not let go of a file sharp has opened itself.
    const image = readFileSync(job.source)
    const meta = await sharp(image).metadata()
    // An animation has several pages: it stays what it is.
    if ((meta.pages ?? 1) > 1) throw new Error('animated')
    // Photos are rotated the way their EXIF data demands; from 5 on that swaps the sides.
    const width = (meta.orientation ?? 1) >= 5 ? meta.height : meta.width
    const encode = step => sharp(image).rotate().resize(step ? { width: step } : undefined).avif({ quality: AVIF_QUALITY, effort: AVIF_EFFORT })
    for (const step of MEDIA_STEPS) {
      if (step >= width) continue
      await placeWhole(fileOfTarget(stepTarget(job.target, step)), part => encode(step).toFile(part))
      mediaCount.steps++
    }
    if (keepOriginals) await placeCopy(job.source, target)
    else await placeWhole(target, part => encode().toFile(part))
    mediaCount.converted++
  }
  catch (error) {
    // What cannot be converted is kept in its own format rather than lost.
    job.target = job.fallback
    await placeCopy(job.source, fileOfTarget(job.target))
    mediaCount.failed++
    if (error.message !== 'animated') note(`NOT CONVERTED ${job.path}: ${error.message}`)
  }
}

const unfinished = () => [...jobs.values()].filter(job => job && !job.done)

async function writeAllMedia() {
  // What failed before comes last: it must not use up every portion.
  const queue = unfinished().sort((a, b) => a.tries - b.tries)
  if (!queue.length) return
  console.log(`Media library: ${queue.length} files …`)
  let count = 0
  const worker = async () => {
    while (queue.length && !offline && !portionIsFull()) {
      const job = queue.shift()
      await writeMedia(job)
      if (!job.done && !offline) queue.push(job)
      if (++count % 100 === 0) console.log(`  ${count} files`)
      if (count % 10 === 0) writeResult()
    }
  }
  await Promise.all(Array.from({ length: WORKERS }, worker))
  if (!offline && doubted.length && record.good.length && !await oldBlogIsThere()) giveUp()
  doubted = []
}

/** The numbers of the run so far, for the one who started it. */
function writeResult(more = {}) {
  if (!dryRun) record.save()
  if (!resultFile) return
  const all = [...jobs.values()].filter(Boolean)
  writeFileSync(resultFile, JSON.stringify({
    files: all.length,
    // One more as long as the texts were not looked through for files.
    left: unfinished().length || (mediaOnly && !record.searched ? 1 : 0),
    // Falls with every file and with every try, as long as the run advances.
    open: unfinished().reduce((sum, job) => sum + 2 - job.tries, 0),
    missing: missingMedia.size,
    offline,
    ...more
  }))
}

const unknownMedia = new Set()

/** New address of an uploaded file; `null` if the address is none or the file is not there. */
function mediaUrl(address) {
  let url
  try {
    url = new URL(address, oldBase)
  }
  catch {
    return null
  }
  const file = fileKey(url.href)
  if (!file) return null
  // A scaled copy (`photo-300x200.jpg`) leads back to its original, which WordPress may have scaled as well (`photo-scaled.jpg`).
  const forms = (name) => {
    const whole = name.replace(/-\d+x\d+(\.[a-z0-9]+)$/i, '$1')
    return [name, whole, whole.replace(/(\.[a-z0-9]+)$/i, '-scaled$1'), whole.replace(/-scaled(\.[a-z0-9]+)$/i, '$1')]
  }
  const own = isOwnHost(file.host) ? uploadPathOfUrl(file.href) : undefined
  // The media library may lie on another host; it names every address there.
  const known = forms(file.key).map(form => pathByAddress.get(form)).find(Boolean) ?? (own && forms(own).find(form => originals.has(form)))
  if (!known && !own) return null
  const path = own ?? known
  // A file that lies in the folder without an entry in the media library is taken along.
  let job = plan(known ?? path, originals.get(known ?? path), file.href)
  // The original is gone, but the old blog may still have the copy the text shows.
  if (job?.missing && own && known !== own) job = plan(own, undefined, file.href)
  if (!job || job.missing) {
    unknownMedia.add(path)
    return null
  }
  return `/uploads/${job.target.split('/').map(encodeURIComponent).join('/')}`
}

/** Links into the old blog become addresses of the new site. */
function internalUrl(address) {
  let url
  try {
    url = new URL(address, oldBase)
  }
  catch {
    return null
  }
  if (!isOwnHost(url.host)) return null
  const id = url.searchParams.get('p') ?? url.searchParams.get('page_id')
  if (id && slugOf.has(id) && PUBLISHED.has(byId.get(id).status)) return newPath(byId.get(id))
  if (url.search) return null
  const key = pathKey(url.pathname)
  if (!key) return `/${url.hash}`
  if (pathOf.has(key)) return `${pathOf.get(key)}${url.hash}`
  const last = key.split('/').at(-1)
  if (key.startsWith(`${tagBase}/`) && tagNames.has(last)) return termAddress(tagBase, tagNames.get(last)) || null
  if (key.startsWith(`${categoryBase}/`) && categoryNames.has(last)) return termAddress(categoryBase, categoryNames.get(last)) || null
  return null
}

const rewrite = address => mediaUrl(address) ?? internalUrl(address) ?? address

// --- Text: WordPress HTML to Markdown ---------------------------------------

const MORE = 'IMPORTMOREMARKER'
const BLOCK = /^<\/?(?:div|p|ul|ol|li|h[1-6]|blockquote|table|thead|tbody|tr|td|th|hr|figure|figcaption|pre|section|center|iframe|script|style)\b/i

const escapeAttr = value => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

function attachmentImage(id) {
  const item = byId.get(id)
  const path = pathById.get(id)
  if (!path || !/\.(jpe?g|png|gif|webp|avif)$/i.test(path)) return ''
  const alt = item.meta.get('_wp_attachment_image_alt') || item.excerpt || item.title || ''
  return `<p><img src="${escapeAttr(`${oldBase}wp-content/uploads/${path}`)}" alt="${escapeAttr(alt)}"></p>`
}

function gallery(attributes, postId) {
  const ids = /\bids=["']?([\d,\s]+)/.exec(attributes)?.[1].split(',').map(id => id.trim()).filter(Boolean)
    ?? attachments.filter(item => item.parent === postId).sort((a, b) => a.order - b.order || Number(a.id) - Number(b.id)).map(item => item.id)
  return `\n\n${ids.map(attachmentImage).filter(Boolean).join('\n\n')}\n\n`
}

/** The address a visitor would open for an embedded player. */
function embedLink(src) {
  const address = decodeHTML(src).replace(/^\/\//, 'https://')
  let url
  try {
    url = new URL(address)
  }
  catch {
    return address
  }
  const youtube = /^\/embed\/([\w-]{6,})/.exec(url.pathname)
  if (/youtube(-nocookie)?\.com$/.test(url.host) && youtube) {
    return youtube[1] === 'videoseries' && url.searchParams.get('list')
      ? `https://www.youtube.com/playlist?list=${url.searchParams.get('list')}`
      : `https://www.youtube.com/watch?v=${youtube[1]}`
  }
  const vimeo = /^\/video\/(\d+)/.exec(url.pathname)
  if (url.host === 'player.vimeo.com' && vimeo) return `https://vimeo.com/${vimeo[1]}`
  return address
}

/** What WordPress does when it shows a text: shortcodes and paragraphs. */
function prepare(content, postId) {
  let html = content.replace(/\r\n?/g, '\n').replace(/[\u2028\u2029]/g, '\n')

  html = html
    .replace(/<!--\s*more[^>]*-->/gi, `\n\n${MORE}\n\n`)
    .replace(/<!--\s*nextpage\s*-->/gi, '\n\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[\s\S]*?<\/style>/gi, '')

  html = html.replace(/\[caption\b([^\]]*)\]([\s\S]*?)\[\/caption\]/gi, (_, attributes, inner) => {
    const image = /(?:<a\b[^>]*>\s*)?<img\b[^>]*>(?:\s*<\/a>)?/i.exec(inner)
    if (!image) return inner
    const caption = (/\bcaption=["']([^"']*)/.exec(attributes)?.[1] ?? inner.replace(image[0], '')).trim()
    return `\n\n<p>${image[0]}${caption ? `<br><em>${caption}</em>` : ''}</p>\n\n`
  })
  html = html.replace(/\[gallery\b([^\]]*)\]/gi, (_, attributes) => gallery(attributes, postId))
  html = html.replace(/<iframe\b[^>]*\bsrc=["']([^"']+)["'][^>]*>(?:\s*<\/iframe>)?/gi, (_, src) => {
    const link = embedLink(src)
    return `\n\n<p><a href="${escapeAttr(link)}">${escapeAttr(link)}</a></p>\n\n`
  })

  // Paragraphs: a blank line separates them, a single line break stays one.
  return html.split(/\n\s*\n/).map((chunk) => {
    const part = chunk.trim()
    if (!part) return ''
    if (part === MORE) return `<p>${MORE}</p>`
    if (BLOCK.test(part)) return part
    return `<p>${part.replace(/\n/g, '<br>\n')}</p>`
  }).join('\n\n')
}

const isElement = (node, name) => node.type === 'element' && (!name || node.tagName === name)

/** Rewrites addresses and removes what Markdown cannot carry. */
function tidy(node) {
  if (!node.children) return
  node.children = node.children.flatMap((child) => {
    if (!isElement(child)) return [child]
    tidy(child)
    const properties = child.properties ?? {}
    if (child.tagName === 'img') {
      if (typeof properties.src !== 'string' || !properties.src) return []
      child.properties = { src: rewrite(properties.src), alt: typeof properties.alt === 'string' ? properties.alt : '' }
      return [child]
    }
    if (child.tagName === 'a') {
      if (typeof properties.href !== 'string' || !properties.href) return child.children
      const href = rewrite(properties.href)
      // A thumbnail that links to its own full size: the image is enough.
      const only = child.children.filter(inner => !(inner.type === 'text' && !inner.value.trim()))
      if (only.length === 1 && isElement(only[0], 'img') && (only[0].properties.src === href || /\.(jpe?g|png|gif|avif|webp)$/i.test(href))) return only
      child.properties = { href }
      if (!hastText(child).trim() && !only.some(inner => isElement(inner, 'img'))) return []
      return [child]
    }
    // Underline has no Markdown; inline styling, anchors and wrappers go.
    if (['span', 'u', 'font', 'center', 'small', 'section', 'figure'].includes(child.tagName)) return child.children
    if (child.tagName === 'figcaption') return [{ type: 'element', tagName: 'p', properties: {}, children: [{ type: 'element', tagName: 'em', properties: {}, children: child.children }] }]
    return [child]
  })
}

function toMarkdownText(content, postId) {
  const tree = fromParse5(parseHtml(`<body>${prepare(content, postId)}</body>`))
  tidy(tree)
  const markdown = toMarkdown(toMdast(tree), {
    extensions: [gfmToMarkdown()],
    bullet: '-',
    emphasis: '*',
    rule: '-',
    fences: true,
    incrementListMarker: true
  })
  let seen = false
  return markdown
    // Only the first marker separates the excerpt.
    .replace(new RegExp(`^${MORE}$`, 'gm'), () => seen ? '' : (seen = true, '<!--more-->'))
    // A line break at the end of a paragraph does nothing.
    .replace(/\\\n(?=\n)/g, '\n')
    .replace(/\\\n?$/, '')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim() + '\n'
}

function plainText(content, postId) {
  const tree = fromParse5(parseHtml(`<body>${prepare(content, postId)}</body>`))
  return hastText(tree).replace(MORE, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').trim()
}

/** One or two sentences for search engines and the slider. */
function describe(item) {
  const manual = decodeHTML(item.excerpt.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
  const summary = manual || plainText(item.content.split(/<!--\s*more/i)[0], item.id) || plainText(item.content, item.id)
  if (summary.length <= 200) return summary
  const cut = summary.slice(0, 200)
  const sentence = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '))
  return sentence > 80 ? cut.slice(0, sentence + 1) : `${cut.slice(0, cut.lastIndexOf(' '))} …`
}

// --- Files -------------------------------------------------------------------

const quote = value => JSON.stringify(value)
const flowList = list => `[${list.map(quote).join(', ')}]`

function frontMatter(fields) {
  const lines = Object.entries(fields)
    .filter(([, value]) => value !== undefined && value !== '' && !(Array.isArray(value) && !value.length))
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? flowList(value) : typeof value === 'number' || typeof value === 'boolean' ? value : quote(value)}`)
  return `---\n${lines.join('\n')}\n---\n\n`
}

const termNames = (item, kind) => [...new Set(item.terms
  .filter(term => term.kind === kind && term.name && term.slug !== 'uncategorized')
  .map(term => decodeHTML(term.name)))]

/** Numbers of the posts the site already has, with their file. */
function existingPostIds() {
  const ids = new Map()
  for (const name of filesIn(postsDir)) {
    if (!name.endsWith('.md')) continue
    const id = /^postId:\s*(\d+)\s*$/m.exec(readFileSync(join(postsDir, name), 'utf8').split(/^---\s*$/m)[1] ?? '')?.[1]
    if (id) ids.set(id, name)
  }
  return ids
}

function write(file, content) {
  if (dryRun) return
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, content)
}

const count = { posts: 0, pages: 0, drafts: 0, existing: 0, shortcodes: 0 }

const EXAMPLES = fileURLToPath(new URL('../sites/demo/content/pages', import.meta.url))
/** A page a new blog begins with, as nobody has touched it: it makes way for the one of the old blog. */
function isExample(file) {
  const plain = path => readFileSync(path, 'utf8').replace(/\r\n/g, '\n').trim()
  const page = plain(file)
  if (page.endsWith('\n---\n\nHere is room for a few words about you and your blog.')) return true
  const example = join(EXAMPLES, basename(file))
  return existsSync(example) && plain(example) === page
}

const SHORTCODE = /\[\/?[a-z][a-z0-9_-]*(?:\s[^\]\n]*)?\]/i

function writeEntries() {
  const postIds = existingPostIds()
  const names = new Set()

  for (const item of entries.filter(entry => entry.type === 'post').sort((a, b) => a.date.localeCompare(b.date) || Number(a.id) - Number(b.id))) {
    const draft = DRAFT.has(item.status)
    // A draft that was never scheduled has no date yet.
    const date = /^\d{4}-\d{2}-\d{2}/.test(item.date) && !item.date.startsWith('0000') ? item.date.slice(0, 10) : today
    const name = stemOf.get(item.id)
    const file = join(postsDir, `${name}.md`)
    const number = numberOf.get(item.id)
    if (existsSync(file) || postIds.has(number)) {
      count.existing++
      note(`SKIPPED post ${item.id}: it is there already as ${existsSync(file) ? `${name}.md` : postIds.get(number)}`)
      continue
    }
    if (number !== item.id) note(`NEW NUMBER ${number} for post ${item.id} ${name}: another post has the old one`)
    if (item.locked) note(`PASSWORD: post ${item.id} ${name} is a draft now`)
    let body
    try {
      body = toMarkdownText(item.content, item.id)
    }
    catch (error) {
      note(`FAILED post ${item.id} ${name}: ${error.message}`)
      continue
    }
    if (!body.trim()) note(`EMPTY text: post ${item.id} ${name}`)
    if (SHORTCODE.test(body)) {
      count.shortcodes++
      note(`SHORTCODE left in the text: post ${item.id} ${name}`)
    }
    const thumbnail = item.meta.get('_thumbnail_id')
    const thumbnailPath = thumbnail ? pathById.get(thumbnail) : undefined
    const image = thumbnailPath ? mediaUrl(`${oldBase}wp-content/uploads/${thumbnailPath}`) : undefined
    write(file, frontMatter({
      postId: Number(number),
      title: decodeHTML(item.title).trim() || `(${item.id})`,
      description: describe(item),
      date,
      image: image ?? undefined,
      pinned: item.sticky ? true : undefined,
      draft: draft ? true : undefined,
      categories: termNames(item, 'category'),
      tags: termNames(item, 'post_tag')
    }) + body)
    count.posts++
    if (draft) count.drafts++
  }

  for (const item of entries.filter(entry => entry.type === 'page')) {
    const draft = DRAFT.has(item.status)
    let slug = slugOf.get(item.id)
    if (names.has(`page:${slug}`)) slug = `${slug}-${item.id}`
    names.add(`page:${slug}`)
    const file = join(pagesDir, `${slug}.md`)
    if (item.locked) note(`PASSWORD: page ${item.id} ${slug} is a draft now`)
    if (existsSync(file) && !isExample(file)) {
      count.existing++
      note(`SKIPPED page ${item.id} "${decodeHTML(item.title).trim()}": there is a page ${slug} already`)
      continue
    }
    let body
    try {
      body = toMarkdownText(item.content, item.id)
    }
    catch (error) {
      note(`FAILED page ${item.id} ${slug}: ${error.message}`)
      continue
    }
    if (SHORTCODE.test(body)) {
      count.shortcodes++
      note(`SHORTCODE left in the text: page ${item.id} ${slug}`)
    }
    const title = decodeHTML(item.title).trim() || slug
    write(file, frontMatter({ title, description: describe(item) || title, draft: draft ? true : undefined }) + body)
    count.pages++
    if (draft) count.drafts++
  }
}

/** Adds the categories of the old blog to the tree of the site; what is there stays. */
function writeCategories() {
  const file = join(siteDir, 'content', 'categories.yml')
  let current = []
  if (existsSync(file)) {
    try {
      current = parseYaml(readFileSync(file, 'utf8'))?.categories ?? []
    }
    catch {
      note('categories.yml could not be read and was left as it is')
      return 0
    }
  }
  const known = new Set(current.map(entry => addressPart(entry.name, true)))
  const added = []
  for (const category of categoryTree) {
    const slug = addressPart(category.name, true)
    if (!slug) note(`category "${category.name}" has no letter that an address can carry and was left out of categories.yml`)
    if (category.slug === 'uncategorized' || !slug || known.has(slug)) continue
    known.add(slug)
    const parent = categoryNames.get(category.parent)
    added.push(parent ? { name: category.name, parent } : { name: category.name })
  }
  if (added.length) {
    write(file, '# Which category belongs to which, in the order they are shown.\n# The administration writes this file (Categories).\n'
      + stringifyYaml({ categories: [...current, ...added] }))
  }
  return added.length
}

/** Writes how the old blog built its addresses into the settings; what the file holds otherwise stays. */
function writePermalinks() {
  const wanted = { post: postPattern, categoryBase, tagBase }
  const changed = Object.keys(wanted).filter(key => wanted[key] !== (storedPermalinks[key] ?? DEFAULT_PERMALINKS[key]))
  if (!changed.length) return false
  if (!existsSync(settingsFile)) {
    note(`settings.yml is missing: permalinks were not written (${JSON.stringify(wanted)})`)
    return false
  }
  let doc
  try {
    doc = parseDocument(readFileSync(settingsFile, 'utf8'))
    if (doc.errors.length) throw new Error(doc.errors[0].message)
  }
  catch {
    note(`settings.yml could not be read: permalinks were not written (${JSON.stringify(wanted)})`)
    return false
  }
  for (const key of changed) doc.setIn(['permalinks', key], wanted[key])
  // Written as the administration does, so that only what is new changes.
  write(settingsFile, doc.toString({ lineWidth: 0, flowCollectionPadding: false }))
  return true
}

/** Every address of the old blog that is another one now, with where its content is. */
function changedAddresses() {
  const published = entries.filter(item => PUBLISHED.has(item.status))
  const taken = new Set(published.map(item => pathKey(newPath(item))))
  const found = new Map()
  const add = (from, to) => {
    let path = from
    try {
      path = decodeURI(from)
    }
    catch {
      // Kept as it is.
    }
    const key = pathKey(path)
    if (!key || key === pathKey(to) || taken.has(key) || found.has(key)) return
    found.set(key, { from: `/${path.replace(/^\/+|\/+$/g, '')}/`, to })
  }

  for (const item of published) {
    const path = oldPathname(item.link)
    if (path) add(path, newPath(item))
  }

  // Categories and tags that a published post carries; a category also
  // shows the posts of those below it.
  const usedCategories = new Set()
  const usedTags = new Set()
  const parentOf = new Map(categoryTree.map(category => [category.slug, category.parent]))
  for (const item of published) {
    if (item.type !== 'post') continue
    for (const term of item.terms) {
      if (term.kind === 'post_tag') usedTags.add(term.slug)
      if (term.kind !== 'category') continue
      for (let slug = term.slug, depth = 0; slug && depth < 20; slug = parentOf.get(slug), depth++) usedCategories.add(slug)
    }
  }
  for (const slug of usedCategories) {
    if (!categoryNames.has(slug)) continue
    const to = termAddress(categoryBase, categoryNames.get(slug))
    if (!to) continue
    const chain = [slug]
    for (let parent = parentOf.get(slug), depth = 0; parent && depth < 20; parent = parentOf.get(parent), depth++) chain.unshift(parent)
    add(`/${categoryBase}/${slug}/`, to)
    if (chain.length > 1) add(`/${categoryBase}/${chain.join('/')}/`, to)
  }
  for (const slug of usedTags) {
    const to = tagNames.has(slug) && termAddress(tagBase, tagNames.get(slug))
    if (to) add(`/${tagBase}/${slug}/`, to)
  }
  return [...found.values()]
}

/** Adds the changed addresses to the redirects of the site; what is listed there stays. */
function writeRedirects() {
  const file = join(siteDir, 'content', 'redirects.yml')
  let current = []
  if (existsSync(file)) {
    try {
      current = parseYaml(readFileSync(file, 'utf8'))?.redirects ?? []
    }
    catch {
      note('redirects.yml could not be read and was left as it is')
      return 0
    }
  }
  const known = new Set(current.map(entry => pathKey(String(entry?.from ?? ''))))
  const added = changedAddresses().filter(entry => !known.has(pathKey(entry.from)))
  if (added.length) {
    write(file, '# Addresses that moved: a visitor of `from` is sent on to `to`.\n'
      + stringifyYaml({ redirects: [...current, ...added] }))
  }
  return added.length
}

// --- Run ---------------------------------------------------------------------

if (!uploadsDir && !fetching) console.log('Neither --uploads nor --fetch: images and files keep the addresses of the old blog.')

/** Reads every text once, so that the files are planned that have no entry in the media library. */
function planTexts() {
  for (const item of entries) {
    try {
      toMarkdownText(item.content, item.id)
    }
    catch {
      // Reported when the texts are written.
    }
  }
}

// The files first: whether an image could be fetched and converted decides its address.
if (dryRun) planTexts()
else {
  await writeAllMedia()
  // Files only the texts name; and once more, because where an original is
  // missing the copy in the text comes into play only then. In a run by
  // portions this waits for the last one.
  while (!unfinished().length && !(goingOn && record.searched)) {
    planTexts()
    if (unfinished().length) await writeAllMedia()
    else record.searched = true
    if (!goingOn && record.searched) break
  }
  if (downloads) rmSync(downloads, { recursive: true, force: true })
  // Node on Windows crashes if it is ended while connections are being closed.
  if (fetching) await new Promise(resolve => setTimeout(resolve, 300))
}
writeResult()
if (offline) fail('The old blog does not answer. Nothing but the files fetched so far was written.')
if (mediaOnly) {
  const left = unfinished().length
  console.log(`media library: ${left} files left, ${missingMedia.size} missing.`)
  process.exit(0)
}
// Addresses in the texts depend on every file: with some left they would be wrong for good.
if (!dryRun && unfinished().length) fail('The time was up before all files were written. Run the import again to go on.')

writeEntries()
const categoriesAdded = writeCategories()
const permalinksWritten = writePermalinks()
const redirectsAdded = writeRedirects()
const unaddressed = publishedPosts.length - permalinkSamples.length

const skippedTypes = new Map()
for (const item of items) {
  if (['post', 'page', 'attachment'].includes(item.type)) continue
  skippedTypes.set(item.type, (skippedTypes.get(item.type) ?? 0) + 1)
}
const scaledOnly = [...jobs.values()].filter(job => job?.scaled)

const summary = [
  dryRun ? 'Dry run: nothing was written.' : `Imported into ${siteDir}.`,
  `posts: ${count.posts}, pages: ${count.pages} (of these drafts: ${count.drafts}); already there and skipped: ${count.existing}`,
  `categories added: ${categoriesAdded}`,
  `addresses of the posts: ${postPattern} (${postPatternFrom})`,
  `categories under /${categoryBase}/ (${categoryBaseOf.from})`,
  `tags under /${tagBase}/ (${tagBaseOf.from})`,
  ...(permalinksWritten ? ['settings.yml: permalinks written'] : []),
  `old addresses that changed and are redirected: ${redirectsAdded}`,
  ...(unaddressed ? [`posts whose old address was no plain path (?p=…) and cannot be redirected: ${unaddressed}`] : []),
  dryRun
    ? `media library: ${[...jobs.values()].filter(Boolean).length} files would be written`
    : `media library: ${mediaCount.converted} images converted with ${mediaCount.steps} narrower versions, ${mediaCount.copied + mediaCount.failed} files copied, ${mediaCount.existing} already there`,
  `files that could not be found: ${missingMedia.size}`,
  `originals missing, widest scaled copy used instead: ${scaledOnly.length}`,
  `texts with shortcodes left in them: ${count.shortcodes}`,
  ...[...skippedTypes].map(([type, number]) => `not imported: ${number} × ${type}`)
]
const details = [
  ...report,
  ...scaledOnly.map(job => `SCALED COPY used for ${job.path}`),
  ...[...missingMedia].sort().map(path => `MISSING ${path}`),
  ...[...unknownMedia].filter(path => !missingMedia.has(path)).sort().map(path => `MISSING ${path} (referred to in a text)`)
]
console.log(summary.join('\n'))
writeResult({ posts: count.posts, pages: count.pages, drafts: count.drafts, existing: count.existing })
if (!dryRun) {
  const reportFile = join(siteDir, '.data', 'import-report.txt')
  write(reportFile, [...summary, '', ...details].join('\n') + '\n')
  console.log(`Details: ${reportFile}`)
}
