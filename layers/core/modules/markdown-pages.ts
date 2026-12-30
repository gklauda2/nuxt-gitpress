import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { toString } from 'mdast-util-to-string'
import { addTemplate, addTypeTemplate, defineNuxtModule } from 'nuxt/kit'
import remarkGfm from 'remark-gfm'
import remarkMdc from 'remark-mdc'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { LANGUAGE_NAMES } from '../../../languageNames.mjs'
import { languageFolder, languagesOfSettings, onlyLanguageOfSettings, pageLanguage } from '../../../languages.mjs'
import { readYaml } from '../build/readYaml'
import { markdownPath, siteBase } from '../shared/utils/filePath'
import type { MarkdownPage } from '../shared/utils/markdownPages'
import { markdownOfHome, markdownOfPage } from '../shared/utils/markdownPages'
import { buildPermalink, resolvePermalinks } from '../shared/utils/permalinks'

// The static build writes the text of every post and page a second time, as
// Markdown next to the page (`/12/my-post/` and `/12/my-post.md`). A page
// names the file in its head (`useMarkdownPage`), and at Vercel its own
// address answers with it when Markdown is asked for (`scripts/one-project.mjs`).
//
// The files under `content/` are read once more: what Nuxt Content keeps of
// them in a public build no longer has the text as it was written. Only what
// has a page is written: a draft has none.

type Head = Record<string, unknown>

const text = (value: unknown) => (typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '')
const list = (value: unknown) => (Array.isArray(value) ? value.map(text).filter(Boolean) : [])

/** Head and text of a content file; nothing for one that cannot be read. */
function readContent(file: string): { head: Head, body: string } | undefined {
  const raw = readFileSync(file, 'utf8').replace(/^\uFEFF/, '')
  const match = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(raw)
  const head = match?.[1]?.trim() ? readYaml(match[1]) : {}
  return head && { head, body: raw.slice(match?.[0].length ?? 0) }
}

interface Node { type: string, depth?: number, identifier?: string, children?: Node[], position?: { start: { offset?: number }, end: { offset?: number } } }
type Range = [start: number, end: number]

// The parser of Nuxt Content: what it takes for code or for a comment is what
// the site shows or hides. Plain Markdown differs in tables and components.
const parser = unified().use(remarkParse).use(remarkMdc).use(remarkGfm)

/**
 * The text as readers of the site get it: without the comments, which are
 * notes of the authors (and the mark where the excerpt ends). In code they
 * are text and stay. `heading` is the title a text without one in its head
 * begins with; `rest` is the text without it.
 */
export function publicText(body: string): { text: string, heading?: string, rest: string } {
  const tree = parser.parse(body) as Node
  const code: Range[] = []
  const html: Range[] = []
  const cuts: Range[] = []
  const rangeOf = (node: Node): Range => [node.position?.start.offset ?? 0, node.position?.end.offset ?? 0]
  const visit = (node: Node) => {
    if (node.type === 'code' || node.type === 'inlineCode') code.push(rangeOf(node))
    if (node.type === 'html') html.push(rangeOf(node))
    // `[//]: # (a note)`, the other way to write a comment.
    if (node.type === 'definition' && node.identifier === '//') cuts.push(rangeOf(node))
    node.children?.forEach(visit)
  }
  visit(tree)

  const around = (ranges: Range[], at: number) => ranges.find(([start, end]) => at >= start && at < end)
  for (let at = body.indexOf('<!--'); at !== -1; at = body.indexOf('<!--', at)) {
    const inCode = around(code, at)
    if (inCode) {
      at = inCode[1]
      continue
    }
    const inHtml = around(html, at)
    const length = /^<!--(?:-?>|[\s\S]*?--!?>)/.exec(body.slice(at, inHtml?.[1]))?.[0].length
    // One that nobody closed hides the rest of its block. Outside of HTML it
    // is text, unless it ends in the same paragraph.
    const blockEnd = inHtml && at + body.slice(at, inHtml[1]).trimEnd().length
    const end = length !== undefined && (inHtml || !/\n[ \t]*\r?\n/.test(body.slice(at, at + length))) ? at + length : blockEnd
    if (end !== undefined) cuts.push([at, end])
    at = end ?? at + 4
  }

  const first = tree.children?.find(node => !['html', 'definition', 'thematicBreak'].includes(node.type))
  const heading = first?.type === 'heading' && first.depth === 1 ? toString(first, { includeHtml: false }).trim() || undefined : undefined
  const text = without(body, cuts)
  return { text, heading, rest: heading ? without(body, [...cuts, rangeOf(first!)]) : text }
}

/** Takes ranges out of a text, and with them the line that held nothing else. */
function without(text: string, ranges: Range[]): string {
  const whole = ranges.map(([start, end]): Range => {
    const before = /(?:^|\n)([ \t]*)$/.exec(text.slice(0, start))
    const after = /^[ \t]*(?:\r?\n|$)/.exec(text.slice(end))
    return before && after ? [start - before[1]!.length, end + after[0].length] : [start, end]
  }).sort((a, b) => a[0] - b[0])
  let left = ''
  let at = 0
  for (const [start, end] of whole) {
    if (start > at) left += text.slice(at, start)
    at = Math.max(at, end)
  }
  return left + text.slice(at)
}

function filesOf(folder: string, warn: (message: string) => void): Array<{ name: string, head: Head, body: string }> {
  if (!existsSync(folder)) return []
  return readdirSync(folder).filter(name => name.endsWith('.md')).flatMap((name) => {
    const content = readContent(join(folder, name))
    if (!content) warn(`${join(folder, name)}: the head of the file cannot be read, there is no Markdown of this page.`)
    // As Nuxt Content does: whatever says something there makes it a draft.
    return content && !content.head.draft ? [{ name: name.slice(0, -'.md'.length), ...content }] : []
  })
}

/** Writes the files into the folder of the built site. Exported for the tests. */
export function writeMarkdownPages(site: string, publicDir: string, fallbackLanguage = 'en', host?: string, warn: (message: string) => void = () => {}): number {
  const content = join(site, 'content')
  const settingsFile = join(content, 'settings.yml')
  const raw = existsSync(settingsFile) ? readFileSync(settingsFile, 'utf8').replace(/^\uFEFF/, '') : ''
  const settings: Head = readYaml(raw) ?? {}
  const { languages, main } = languagesOfSettings(raw) as { languages: string[], main?: string }
  const { post: pattern } = resolvePermalinks(settings.permalinks).permalinks
  const base = siteBase(text(settings.url)) ?? siteBase(host ? `https://${host}` : undefined)
  let written = 0

  function write(path: string, markdown: string): boolean {
    const page = join(publicDir, ...path.split('/').filter(Boolean), 'index.html')
    const file = join(publicDir, markdownPath(path))
    // The file of a page called `index` would be the one of the home page.
    if (path === '/index/') return false
    // No file without its page, and none in the place of one the blog brings.
    if (!existsSync(page) || existsSync(file)) return false
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, markdown)
    written++
    return true
  }

  const codes: string[] = languages.length ? languages : [onlyLanguageOfSettings(raw) ?? fallbackLanguage]
  const folderOf = (code: string) => (languages.length && code !== main ? code : '')
  for (const code of codes) {
    const folder = folderOf(code)
    const prefix = folder ? `/${folder}` : ''
    const language = pageLanguage(code)

    const entries = (kind: 'pages' | 'posts') => filesOf(join(content, ...languageFolder(folder, kind).split('/')), warn).flatMap(({ name, head, body }): MarkdownPage[] => {
      const slug = text(head.slug)
      const path = kind === 'pages' ? `/${slug || name}/` : buildPermalink(pattern, { postId: Number(head.postId), stem: name, date: text(head.date), slug })
      const own = publicText(body)
      const title = text(head.title)
      const entry: MarkdownPage = {
        title: title || own.heading || (kind === 'posts' ? name.replace(/^\d{4}-\d{2}-\d{2}-/, '') : name),
        description: text(head.description),
        path: `${prefix}${path}`,
        language,
        // A text that begins with its title does not get it twice.
        text: title ? own.text : own.rest,
        ...(kind === 'posts' ? { date: text(head.date), categories: list(head.categories), tags: list(head.tags) } : {})
      }
      return write(entry.path, markdownOfPage(entry, base)) ? [entry] : []
    })
    // Pages first: where a post has the same address, the page is what is shown.
    const pages = entries('pages')
    const posts = entries('posts').sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))

    const own = folder ? Object.entries((settings.translations ?? {}) as Record<string, Head>).find(([other]) => other.toLowerCase() === code)?.[1] : undefined
    write(`${prefix}/`, markdownOfHome({
      title: text(own?.title) || text(settings.title) || 'Blog',
      tagline: text(own?.tagline) || text(settings.tagline),
      path: `${prefix}/`,
      language,
      pages,
      posts,
      languages: languages.filter(other => other !== code).map(other => ({ name: LANGUAGE_NAMES[other as keyof typeof LANGUAGE_NAMES] ?? other, path: folderOf(other) ? `/${folderOf(other)}/` : '/' }))
    }, base))
  }
  return written
}

export default defineNuxtModule({
  meta: { name: 'blog-markdown-pages' },

  setup(_options, nuxt) {
    // Only the static build has the files.
    const markdownPages = process.env.BLOG_ADMIN !== '1' && !nuxt.options.dev && !!nuxt.options.nitro.static

    addTemplate({
      filename: 'blog-markdown.mjs',
      getContents: () => `export const markdownPages = ${JSON.stringify(markdownPages)}\n`
    })
    addTypeTemplate({
      filename: 'types/blog-markdown.d.ts',
      getContents: () => `declare module '#build/blog-markdown.mjs' {\n  export const markdownPages: boolean\n}\n`
    })
    if (!markdownPages) return

    const language = String((nuxt.options as { i18n?: { defaultLocale?: string } }).i18n?.defaultLocale ?? 'en')
    nuxt.hook('nitro:init', (nitro) => {
      nitro.hooks.hook('prerender:done', () => {
        if (!nitro.options.static) return
        const count = writeMarkdownPages(nuxt.options.rootDir, nitro.options.output.publicDir, language, process.env.VERCEL_PROJECT_PRODUCTION_URL, message => nitro.logger.warn(message))
        nitro.logger.success(`${count} pages also written as Markdown`)
      })
    })
  }
})
