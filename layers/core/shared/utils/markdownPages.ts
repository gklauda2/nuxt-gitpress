import { stringify } from 'yaml'
import { canonicalAddress, markdownPath } from './filePath'

// The pages of the blog as Markdown, for programs that read them on behalf of
// someone: an AI agent asks for `text/markdown`, and gets the text without
// everything a page has around it. The texts are written in Markdown anyway.

export interface MarkdownPage {
  title: string
  description?: string
  // Only posts have one.
  date?: string
  // Address of the page, without the site.
  path: string
  language: string
  categories?: string[]
  tags?: string[]
  // The text of the file, without its head and its comments
  text: string
}

/** A post or a page with a head that says what it is; who wrote it is not in there, as on the site. */
export function markdownOfPage(page: MarkdownPage, base?: string): string {
  const head = {
    title: page.title,
    ...(page.description ? { description: page.description } : {}),
    ...(page.date ? { date: page.date } : {}),
    url: canonicalAddress(base, page.path),
    language: page.language,
    ...(page.categories?.length ? { categories: page.categories } : {}),
    ...(page.tags?.length ? { tags: page.tags } : {})
  }
  return `---\n${stringify(head, { lineWidth: 0 })}---\n\n# ${inLine(page.title)}\n\n${page.text.trim()}\n`
}

export interface MarkdownHome {
  title: string
  tagline?: string
  path: string
  language: string
  pages: Array<Pick<MarkdownPage, 'title' | 'path'>>
  // Newest first
  posts: Array<Pick<MarkdownPage, 'title' | 'path' | 'date' | 'description'>>
  // The same page in the other languages
  languages?: Array<{ name: string, path: string }>
}

const inLine = (text: string) => text.replace(/\s+/g, ' ').trim()
const link = (title: string, path: string) => `[${inLine(title).replace(/[\\[\]]/g, '\\$&')}](${encodeURI(path)})`

/** With more posts than this, the list says their titles only. */
const DESCRIBED_POSTS = 200

/** The home page as Markdown lists every page and every post: from there an agent finds all of the blog. */
export function markdownOfHome(home: MarkdownHome, base?: string): string {
  const described = home.posts.length <= DESCRIBED_POSTS
  const head = { title: home.title, ...(home.tagline ? { description: home.tagline } : {}), url: canonicalAddress(base, home.path), language: home.language }
  const blocks = [
    `# ${inLine(home.title)}`,
    ...(home.tagline ? [`> ${inLine(home.tagline)}`] : []),
    ...(home.pages.length ? ['## Pages', home.pages.map(page => `- ${link(page.title, markdownPath(page.path))}`).join('\n')] : []),
    ...(home.posts.length
      ? ['## Posts', home.posts.map(post => `- ${post.date ? `${post.date}: ` : ''}${link(post.title, markdownPath(post.path))}${described && post.description ? ` – ${inLine(post.description)}` : ''}`).join('\n')]
      : []),
    ...(home.languages?.length ? ['## Languages', home.languages.map(language => `- ${link(language.name, markdownPath(language.path))}`).join('\n')] : [])
  ]
  return `---\n${stringify(head, { lineWidth: 0 })}---\n\n${blocks.join('\n\n')}\n`
}
