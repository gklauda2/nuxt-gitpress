import { markdownPages } from '#build/blog-markdown.mjs'

/** Says in the head of a page where its text lies as Markdown (`modules/markdown-pages.ts`); `path` is the address of the page. */
export function useMarkdownPage(path: () => string) {
  // A page called `index` has none: its file would be the one of the home page.
  if (!markdownPages || path() === '/index/') return
  useHead({
    link: () => [{ rel: 'alternate', key: 'markdown', type: 'text/markdown', href: markdownPath(path()) }]
  })
}
