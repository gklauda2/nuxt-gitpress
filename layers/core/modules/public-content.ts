import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineNuxtModule } from '@nuxt/kit'
import { languagesOfSettings } from '../../../languages.mjs'

// What the public site must not carry. Nuxt Content puts every file it read
// into the data the browser loads (`/__nuxt_content/…`), whether or not a
// page ever asks for it. So the public build empties what is not public while
// the files are read:
//
// - A draft keeps what places it (file, number, date, the mark `draft`) and
//   loses everything a reader could learn from: title, description, text,
//   pictures, categories and tags.
// - The raw text of a file is for the editor only.
//
// - A text in a language that was taken out of the blog loses the same as a
//   draft: its file is still there, but no page shows it.
//
// - A post with an excerpt gets a mark where the excerpt ends, so that "Read
//   more" in a list leads to where the reader stopped and not to the top.
//
// The administration is built with everything; its data is behind the
// sign-in (`layers/editor/server/middleware/content-data.ts`).

type Content = Record<string, unknown>

function emptied(tree: unknown): unknown {
  if (typeof tree !== 'object' || tree === null) return tree
  const node = tree as { value?: unknown, children?: unknown, toc?: unknown }
  if (Array.isArray(node.value)) return { ...node, value: [], toc: undefined }
  if (Array.isArray(node.children)) return { ...node, children: [], toc: undefined }
  return tree
}

/** Empties a draft and drops the raw text. Exported for the tests. */
export function withoutPrivateParts(content: Content): void {
  if ('rawbody' in content) content.rawbody = ''
  // As Nuxt Content does: `draft: "yes"` is a draft too.
  if (!content.draft) return
  content.title = ''
  content.description = ''
  content.body = emptied(content.body)
  if ('excerpt' in content) content.excerpt = undefined
  for (const field of ['image', 'imageThumb', 'imageSrcset', 'featuredImage', 'slug']) {
    if (field in content) content[field] = undefined
  }
  if ('categories' in content) content.categories = []
  if ('tags' in content) content.tags = []
  if ('seo' in content) content.seo = {}
}

/** Whether the file lies in the folder of a language the blog is not written in: `en/posts/…`. */
export function isOfOtherLanguage(stem: unknown, languages: ReadonlyArray<string | undefined>): boolean {
  const folder = /^([^/]+)\/(?:posts|pages|sidebar)\//.exec(String(stem ?? ''))?.[1]
  return folder !== undefined && !languages.slice(1).includes(folder)
}

/** The name of the mark where the excerpt of a post ends: `more-12`, as WordPress has it. */
export const moreAnchor = (postId: unknown) => `more-${postId}`

// Below a header that stays in place; a theme sets the variable to its height.
const ANCHOR_STYLE = 'display:block;scroll-margin-top:var(--more-anchor-offset,5rem)'

function listOf(tree: unknown): unknown[] | undefined {
  if (typeof tree !== 'object' || tree === null) return undefined
  const node = tree as { value?: unknown, children?: unknown }
  if (Array.isArray(node.value)) return node.value
  if (Array.isArray(node.children)) return node.children
  return undefined
}

/**
 * Puts an empty mark into the text of a post where its excerpt ends. The
 * excerpt is the first blocks of the text, so its length says where. Exported
 * for the tests.
 */
export function withMoreAnchor(content: Content): void {
  const excerpt = listOf(content.excerpt)
  const body = listOf(content.body)
  if (!excerpt?.length || !body || excerpt.length >= body.length || content.postId === undefined) return
  const id = moreAnchor(content.postId)
  const compact = Array.isArray((content.body as { value?: unknown }).value)
  body.splice(excerpt.length, 0, compact
    ? ['span', { id, style: ANCHOR_STYLE }]
    : { type: 'element', tag: 'span', props: { id, style: ANCHOR_STYLE }, children: [] })
}

export default defineNuxtModule({
  meta: { name: 'blog-public-content' },
  setup(_options, nuxt) {
    if (process.env.BLOG_ADMIN === '1') return
    const file = join(nuxt.options.rootDir, 'content', 'settings.yml')
    const { languages } = languagesOfSettings(existsSync(file) ? readFileSync(file, 'utf8') : '')
    // The hook comes from Nuxt Content.
    nuxt.hook('content:file:afterParse' as never, ((context: { content: Content, collection?: { name?: string } }) => {
      const name = context.collection?.name
      if (isOfOtherLanguage(context.content.stem, languages)) {
        withoutPrivateParts(Object.assign(context.content, { draft: true }))
        return
      }
      if (name === 'posts' || name === 'pages') withoutPrivateParts(context.content)
      if (name === 'posts') withMoreAnchor(context.content)
    }) as never)
  }
})
