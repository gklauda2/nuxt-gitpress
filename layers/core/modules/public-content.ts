import { defineNuxtModule } from '@nuxt/kit'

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
  if (content.draft !== true) return
  content.title = ''
  content.description = ''
  content.body = emptied(content.body)
  if ('excerpt' in content) content.excerpt = undefined
  for (const field of ['image', 'imageThumb', 'featuredImage', 'slug']) {
    if (field in content) content[field] = undefined
  }
  if ('categories' in content) content.categories = []
  if ('tags' in content) content.tags = []
  if ('seo' in content) content.seo = {}
}

export default defineNuxtModule({
  meta: { name: 'blog-public-content' },
  setup(_options, nuxt) {
    if (process.env.BLOG_ADMIN === '1') return
    // The hook comes from Nuxt Content.
    nuxt.hook('content:file:afterParse' as never, ((context: { content: Content, collection?: { name?: string } }) => {
      const name = context.collection?.name
      if (name === 'posts' || name === 'pages') withoutPrivateParts(context.content)
    }) as never)
  }
})
