// Reads the export of a WordPress blog (WXR) in the browser, piece by piece:
// never more than one entry is held at a time, however large the file is.
//
// Only what the import needs goes on from here to the repository. Comments,
// with the addresses of those who wrote them, the accounts of the old blog,
// passwords and the settings of plugins stay on the computer.

export type ExportProblem = 'zip' | 'blogger' | 'foreign' | 'incomplete' | 'mixed'

export class ExportError extends Error {
  problem: ExportProblem

  constructor(problem: ExportProblem) {
    super(problem)
    this.problem = problem
    this.name = 'ExportError'
  }
}

export interface ExportSummary {
  title: string
  // Address of the old blog
  address: string
  posts: number
  pages: number
  // Of the posts and pages: not to be seen on the old blog
  drafts: number
  // Of the drafts: readable with a password on the old blog
  locked: number
  // Files of the media library
  files: number
  // Not taken over
  comments: number
}

const CHANNEL_PARTS = new Set(['title', 'link', 'wp:wxr_version', 'wp:base_site_url', 'wp:base_blog_url', 'wp:category', 'wp:tag'])
const ITEM_PARTS = new Set([
  'title', 'link', 'content:encoded', 'excerpt:encoded', 'category',
  'wp:post_id', 'wp:post_date', 'wp:post_name', 'wp:status', 'wp:post_parent', 'wp:menu_order', 'wp:post_type', 'wp:is_sticky', 'wp:attachment_url'
])
const META_KEYS = new Set(['_wp_attached_file', '_wp_attachment_image_alt', '_thumbnail_id', '_menu_item_url'])
// Menus are not taken over, but tell under which word categories were listed.
const TYPES = new Set(['post', 'page', 'attachment', 'nav_menu_item'])
const HIDDEN = new Set(['draft', 'private', 'pending', 'future'])

const CDATA = '<![CDATA['
const CDATA_END = ']]>'

/**
 * Where `token` next stands outside of CDATA: a text may well contain
 * `</item>`. Nothing if it has not arrived yet; `resume` is then the place to
 * go on searching from.
 */
function findOutside(text: string, token: string, from: number): { at: number, resume: number } {
  let position = from
  for (;;) {
    const found = text.indexOf(token, position)
    const quoted = text.indexOf(CDATA, position)
    if (quoted !== -1 && (found === -1 || quoted < found)) {
      const end = text.indexOf(CDATA_END, quoted + CDATA.length)
      if (end === -1) return { at: -1, resume: quoted }
      position = end + CDATA_END.length
      continue
    }
    if (found !== -1) return { at: found, resume: found }
    // The end of the text may hold the beginning of either.
    return { at: -1, resume: Math.max(position, text.length - Math.max(token.length, CDATA.length)) }
  }
}

interface Part { name: string, whole: string, inner: string }

/** The elements directly below an element, each as it stands in the file. */
export function partsOf(inner: string): Part[] {
  const parts: Part[] = []
  const opening = /<([A-Za-z][\w:.-]*)(?:\s[^<>]*?)?(\/)?>/g
  for (let match = opening.exec(inner); match; match = opening.exec(inner)) {
    const name = match[1]!
    const start = opening.lastIndex
    if (match[2]) {
      parts.push({ name, whole: match[0], inner: '' })
      continue
    }
    const { at } = findOutside(inner, `</${name}>`, start)
    if (at === -1) break
    const end = at + name.length + 3
    parts.push({ name, whole: inner.slice(match.index, end), inner: inner.slice(start, at) })
    opening.lastIndex = end
  }
  return parts
}

/** Text of a small element: a word, a number or an address. */
function plain(inner: string): string {
  const pieces: string[] = []
  let position = 0
  for (;;) {
    const quoted = inner.indexOf(CDATA, position)
    const outside = inner.slice(position, quoted === -1 ? undefined : quoted)
    pieces.push(outside.replace(/&(amp|lt|gt|quot|apos|#0?39);/g, (_, name: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"' })[name] ?? '\''))
    if (quoted === -1) return pieces.join('').trim()
    const end = inner.indexOf(CDATA_END, quoted)
    pieces.push(inner.slice(quoted + CDATA.length, end === -1 ? undefined : end))
    if (end === -1) return pieces.join('').trim()
    position = end + CDATA_END.length
  }
}

/**
 * Takes the text of one or more export files (WordPress splits a large blog
 * into several) and gives back one export with only what the import needs.
 */
export class ExportReader {
  readonly summary: ExportSummary = { title: '', address: '', posts: 0, pages: 0, drafts: 0, locked: 0, files: 0, comments: 0 }
  private buffer = ''
  private resume = 0
  // Before the entries, inside of one, or between them.
  private place: 'head' | 'item' | 'between' = 'head'
  private known = new Set<string>()
  private begun = false
  // The end of the file has been seen; comments of plugins may follow it.
  private ended = false

  /** The next piece of a file. Returns what can be passed on already. */
  read(chunk: string): string {
    this.buffer += chunk
    let out = ''
    for (;;) {
      if (this.place !== 'item') {
        const { at, resume } = findOutside(this.buffer, '<item', this.resume)
        if (at === -1) {
          // Between entries nothing is kept; the head is needed as a whole.
          if (this.place === 'between') this.drop(resume)
          else this.resume = resume
          return out
        }
        // `<item` could go on as another name; the character behind it tells.
        const next = this.buffer[at + 5]
        if (next === undefined) {
          this.resume = at
          return out
        }
        if (!/[\s>]/.test(next)) {
          this.resume = at + 5
          continue
        }
        if (this.place === 'head') out += this.head(this.buffer.slice(0, at))
        this.drop(at)
        this.place = 'item'
      }
      const { at, resume } = findOutside(this.buffer, '</item>', this.resume)
      if (at === -1) {
        this.resume = resume
        return out
      }
      out += this.item(this.buffer.slice(this.buffer.indexOf('>') + 1, at))
      this.drop(at + '</item>'.length)
      this.place = 'between'
    }
  }

  /** The end of a file. `last`: no other follows. */
  finish(last: boolean): string {
    let out = ''
    if (this.place === 'head') out += this.head(this.buffer)
    // PHP that runs out of time or memory leaves an export without its end.
    if (this.place === 'item' || !(this.ended || this.buffer.includes('</rss>'))) throw new ExportError('incomplete')
    this.buffer = ''
    this.resume = 0
    this.place = 'head'
    this.ended = false
    return last ? `${out}</channel></rss>\n` : out
  }

  private drop(until: number) {
    if (this.place === 'between' && this.buffer.includes('</rss>')) this.ended = true
    this.buffer = this.buffer.slice(until)
    this.resume = 0
  }

  private head(text: string): string {
    if (text.startsWith('PK')) throw new ExportError('zip')
    if (/<feed\b/.test(text.slice(0, 5000))) throw new ExportError('blogger')
    const channel = text.indexOf('<channel>')
    if (channel === -1 || !text.includes('<wp:wxr_version>')) throw new ExportError('foreign')

    const parts = partsOf(text.slice(channel + '<channel>'.length))
    // Two blogs use the same numbers: one would push out the entries of the other.
    const bare = (address: string) => address.replace(/^https?:\/\/(?:www\.)?/, '').replace(/\/+$/, '')
    const address = plain(parts.find(part => part.name === 'link')?.inner ?? '')
    if (this.begun && bare(address) !== bare(this.summary.address)) throw new ExportError('mixed')

    const kept: string[] = []
    for (const part of parts) {
      if (!CHANNEL_PARTS.has(part.name)) continue
      // Of a second file only the categories and tags are new.
      if (this.begun && !['wp:category', 'wp:tag'].includes(part.name)) continue
      if (part.name === 'title') this.summary.title = plain(part.inner)
      if (part.name === 'link') this.summary.address = address
      kept.push(part.whole)
    }
    const opening = this.begun ? '' : '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel>\n'
    this.begun = true
    return `${opening}${kept.join('\n')}\n`
  }

  private item(text: string): string {
    const parts = partsOf(text)
    const value = (name: string) => plain(parts.find(part => part.name === name)?.inner ?? '')
    const type = value('wp:post_type')
    const status = value('wp:status')
    if (!TYPES.has(type)) return ''

    // Files can overlap, or be chosen twice.
    const id = value('wp:post_id')
    if (this.known.has(id)) return ''
    this.known.add(id)

    const { summary } = this
    const written = type === 'post' || type === 'page'
    if (written && status !== 'publish' && !HIDDEN.has(status)) return ''
    const locked = written && value('wp:post_password') !== ''
    if (written) {
      summary[type === 'post' ? 'posts' : 'pages']++
      if (HIDDEN.has(status) || locked) summary.drafts++
      if (locked) summary.locked++
      summary.comments += parts.filter(part => part.name === 'wp:comment').length
    }
    if (type === 'attachment') summary.files++

    const kept = parts.filter(part => ITEM_PARTS.has(part.name)
      || (part.name === 'wp:postmeta' && META_KEYS.has(plain(partsOf(part.inner).find(meta => meta.name === 'wp:meta_key')?.inner ?? ''))))
    // That there was a password matters, not which.
    const mark = locked ? '<wp:post_password>1</wp:post_password>\n' : ''
    return `<item>\n${kept.map(part => part.whole).join('\n')}\n${mark}</item>\n`
  }
}

/** Reads the chosen files; the result is the export for the repository, packed. */
export async function readExport(files: File[], onProgress: (share: number) => void = () => {}): Promise<{ summary: ExportSummary, packed: Blob }> {
  const reader = new ExportReader()
  const total = files.reduce((sum, file) => sum + file.size, 0) || 1
  let read = 0

  async function* entries() {
    const encoder = new TextEncoder()
    for (const [index, file] of files.entries()) {
      const decoder = new TextDecoder()
      const source = file.stream().getReader()
      for (;;) {
        const { value, done } = await source.read()
        const out = reader.read(done ? decoder.decode() : decoder.decode(value, { stream: true }))
        if (out) yield encoder.encode(out)
        if (done) break
        read += value.length
        onProgress(read / total)
      }
      yield encoder.encode(reader.finish(index === files.length - 1))
    }
  }

  // On its way through the streams of a browser an error loses its kind.
  let refused: unknown
  const source = entries()
  const stream = new ReadableStream<Uint8Array<ArrayBuffer>>({
    async pull(controller) {
      try {
        const { value, done } = await source.next()
        if (done) controller.close()
        else controller.enqueue(value)
      } catch (error) {
        refused = error
        throw error
      }
    }
  })
  try {
    const packed = await new Response(stream.pipeThrough(new CompressionStream('gzip'))).blob()
    return { summary: reader.summary, packed }
  } catch (error) {
    throw refused ?? error
  }
}
