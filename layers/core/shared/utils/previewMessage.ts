// Messages between the editor and the preview in the iframe. Both live on
// the same origin; the receivers check the sender anyway.

export const PREVIEW_READY = 'blog-preview-ready'
export const PREVIEW_UPDATE = 'blog-preview-update'

export type PreviewView = 'post' | 'list'

/** What the editor knows about a post before it is saved. */
export interface PostDraft {
  postId: number
  slug: string
  // The name in the address, where it is not the one of the file (`slug:` in
  // the file): a translation keeps the file name of the main language.
  addressSlug: string
  title: string
  description: string
  date: string
  image: string
  categories: string[]
  tags: string[]
  featured: boolean
  featuredImage: string
  pinned: boolean
  // Not on the public site yet (`draft: true` in the file).
  isDraft: boolean
  markdown: string
}

/** What the editor knows about a static page before it is saved. */
export interface PageDraft {
  // File name without extension and public address: `/about`
  slug: string
  // The name in the address, where it is not the file name (`slug:` in the file).
  addressSlug: string
  title: string
  description: string
  // Not on the public site yet (`draft: true` in the file).
  isDraft: boolean
  markdown: string
}

/** What the preview is to show: a post (as its page or as a list entry) or a static page. */
export type PreviewContent
  = | { kind: 'post', view: PreviewView, draft: PostDraft }
    | { kind: 'page', draft: PageDraft }

export type PreviewUpdateMessage = { type: typeof PREVIEW_UPDATE } & PreviewContent

export function isPreviewUpdate(data: unknown): data is PreviewUpdateMessage {
  if (typeof data !== 'object' || data === null) return false
  const message = data as { type?: unknown, kind?: unknown }
  return message.type === PREVIEW_UPDATE && (message.kind === 'post' || message.kind === 'page')
}

/** Separates the front matter (between two `---` lines) from the text of a Markdown file. */
export function stripFrontmatter(raw: string): string {
  const match = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/.exec(raw)
  return (match ? raw.slice(match[0].length) : raw).replace(/^(?:\r?\n)+/, '')
}

export function emptyPageDraft(): PageDraft {
  return { slug: '', addressSlug: '', title: '', description: '', isDraft: false, markdown: '' }
}

export function emptyDraft(postId: number, date: string): PostDraft {
  return {
    postId,
    slug: '',
    addressSlug: '',
    title: '',
    description: '',
    date,
    image: '',
    categories: [],
    tags: [],
    featured: false,
    featuredImage: '',
    pinned: false,
    isDraft: false,
    markdown: ''
  }
}
