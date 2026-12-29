import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { addTemplate, addTypeTemplate, createResolver, defineNuxtModule, useLogger } from 'nuxt/kit'
import { parse } from 'yaml'
import { permalinkRoute, redirectTarget, resolvePermalinks, sharesPageRoute } from '../shared/utils/permalinks'

// The addresses of a blog are its own: `settings.yml` says how the address of
// a post is built and under which words categories and tags are listed (see
// `shared/utils/permalinks.ts`). Routes exist before the first page is
// rendered, so the settings are read here, while the site is put together:
//
// - the pages get the values as `#build/permalinks.mjs`, for their links,
// - the route of the posts is made from the pattern,
// - the routes of categories and tags move to their base.
//
// Addresses that follow no pattern (single posts of an imported blog, a blog
// whose scheme cannot be kept) are listed in `content/redirects.yml` and
// answer with a redirect to where the content is now.
//
// A change to either file takes effect with the next build or the next start
// of the development server.

interface Redirect {
  from: string
  to: string
}

/** A YAML file of the content folder; nothing if it is missing or cannot be read. */
function readYaml(file: string): unknown {
  if (!existsSync(file)) return undefined
  try {
    return parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  }
  catch {
    return undefined
  }
}

/** An address of this site: starts with one slash, no line breaks, no wildcards of the router. */
const isPath = (value: unknown): value is string => typeof value === 'string' && /^\/(?!\/)[^\s*:]*$/.test(value)

function readRedirects(file: string): Redirect[] {
  const data = readYaml(file) as { redirects?: unknown } | undefined
  if (!Array.isArray(data?.redirects)) return []
  const seen = new Set<string>()
  const redirects: Redirect[] = []
  for (const entry of data.redirects as Array<Partial<Redirect>>) {
    if (!isPath(entry?.from) || !isPath(entry?.to)) continue
    // One form for the lookup: without the closing slash.
    const from = entry.from.replace(/\/+$/, '') || '/'
    if (from === '/' || from === entry.to.replace(/\/+$/, '') || seen.has(from)) continue
    seen.add(from)
    redirects.push({ from, to: entry.to })
  }
  return redirects
}

export default defineNuxtModule({
  meta: { name: 'blog-permalinks' },

  setup(_options, nuxt) {
    const logger = useLogger('blog')
    const { resolve } = createResolver(import.meta.url)
    const contentDir = join(nuxt.options.rootDir, 'content')

    const settings = readYaml(join(contentDir, 'settings.yml')) as { permalinks?: unknown } | undefined
    const { permalinks, problems } = resolvePermalinks(settings?.permalinks)
    for (const problem of problems) logger.warn(`settings.yml: ${problem}`)

    addTemplate({
      filename: 'permalinks.mjs',
      getContents: () => `export const permalinks = ${JSON.stringify(permalinks)}\n`
    })
    addTypeTemplate({
      filename: 'types/permalinks.d.ts',
      getContents: () => `declare module '#build/permalinks.mjs' {\n  export const permalinks: { post: string, categoryBase: string, tagBase: string }\n}\n`
    }, { nuxt: true, nitro: true, shared: true })

    const bases: Array<[string, string]> = [['/category', `/${permalinks.categoryBase}`], ['/tag', `/${permalinks.tagBase}`]]

    nuxt.hook('pages:extend', (pages) => {
      for (const page of pages) {
        for (const [from, to] of bases) {
          if (from !== to && (page.path === from || page.path.startsWith(`${from}/`))) page.path = `${to}${page.path.slice(from.length)}`
        }
      }

      // `/%postname%/` looks like the address of a static page: one route
      // serves both and decides by what exists.
      if (sharesPageRoute(permalinks.post)) {
        const page = pages.find(entry => entry.file?.replace(/\\/g, '/').endsWith('/pages/[slug].vue'))
        if (page) page.file = resolve('../app/permalink/either.vue')
        return
      }
      pages.push({ name: 'post', path: permalinkRoute(permalinks.post), file: resolve('../app/permalink/post.vue') })
    })

    const redirects = readRedirects(join(contentDir, 'redirects.yml'))
    if (!redirects.length) return

    // On a server the rule answers with a real redirect; the static build
    // writes a small page for each address that sends the reader on.
    nuxt.options.routeRules ||= {}
    for (const { from, to } of redirects) nuxt.options.routeRules[from] = { redirect: { to: redirectTarget(to), statusCode: 301 } }

    nuxt.hook('prerender:routes', ({ routes }) => {
      if (!nuxt.options.nitro.static) return
      for (const { from } of redirects) routes.add(`${from}/`)
    })
  }
})
