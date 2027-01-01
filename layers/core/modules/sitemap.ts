import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'
import { languagesOfSettings } from '../../../languages.mjs'
import { readYaml } from '../build/readYaml'
import { canonicalAddress, markdownPath, siteBase } from '../shared/utils/filePath'
import { resolvePermalinks } from '../shared/utils/permalinks'

// The static build lists the pages of the site for search engines:
// `/sitemap.xml`, and a `/robots.txt` that says where it is. Both need the
// full address of the site, as a feed does; without one there is neither.
//
// A file the blog brings itself under one of the names stays.

/** What the site was built with and a search engine should know, as paths. */
export function sitemapPaths(publicDir: string, folders: string[], termBases: string[]): string[] {
  // A page that only sends the reader on is not one to be found.
  const isPage = (path: string) => {
    const file = join(publicDir, path, 'index.html')
    return existsSync(file) && !/<meta http-equiv="refresh"/i.test(readFileSync(file, 'utf8'))
  }
  const paths = new Set<string>()

  // Every post, every page and the home pages have their Markdown beside them
  // (`modules/markdown-pages.ts`). What has none is not listed: the further
  // pages of a list, the search, short addresses and old names of a post.
  for (const entry of readdirSync(publicDir, { recursive: true, encoding: 'utf8' })) {
    const name = entry.replace(/\\/g, '/')
    if (!name.endsWith('.md')) continue
    const path = name === 'index.md' ? '/' : `/${name.slice(0, -'.md'.length)}/`
    if (markdownPath(path) === `/${name}` && isPage(path)) paths.add(path)
  }

  for (const folder of folders) {
    for (const base of termBases) {
      const path = `/${[folder, base].filter(Boolean).join('/')}/`
      const dir = join(publicDir, path)
      if (!existsSync(dir)) continue
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const term = `${path}${entry.name}/`
        if (entry.isDirectory() && isPage(term)) paths.add(term)
      }
    }
  }

  // Where the administration is, there is no page of the blog.
  return [...paths].filter(path => !/^\/admin\//i.test(path)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
}

const escapeXml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&apos;').replace(/"/g, '&quot;')

export function sitemapXml(base: string, paths: string[]): string {
  const entries = paths.map(path => `  <url><loc>${escapeXml(canonicalAddress(base, path))}</loc></url>\n`).join('')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}</urlset>\n`
}

/** Everything may be read. The administration is not named here: it says itself that it is not to be listed. */
export const robotsText = (base: string) => `User-agent: *\nDisallow:\n\nSitemap: ${base}/sitemap.xml\n`

/** Writes both files into the folder of the built site. Returns how many pages are listed. */
export function writeSitemap(site: string, publicDir: string, host?: string): number {
  const file = join(site, 'content', 'settings.yml')
  const raw = existsSync(file) ? readFileSync(file, 'utf8').replace(/^\uFEFF/, '') : ''
  const settings = readYaml(raw) ?? {}
  const base = siteBase(String(settings.url ?? '')) ?? siteBase(host ? `https://${host}` : undefined)
  if (!base) return 0

  const { languages, main } = languagesOfSettings(raw) as { languages: string[], main?: string }
  const { categoryBase, tagBase } = resolvePermalinks(settings.permalinks).permalinks
  const paths = sitemapPaths(publicDir, ['', ...languages.filter(code => code !== main)], [categoryBase, tagBase])

  const write = (name: string, text: string) => {
    if (!existsSync(join(publicDir, name)) && !existsSync(join(site, 'public', name))) writeFileSync(join(publicDir, name), text)
  }
  write('sitemap.xml', sitemapXml(base, paths))
  write('robots.txt', robotsText(base))
  return paths.length
}

export default defineNuxtModule({
  meta: { name: 'blog-sitemap' },

  setup(_options, nuxt) {
    if (process.env.BLOG_ADMIN === '1' || nuxt.options.dev || !nuxt.options.nitro.static) return
    nuxt.hook('nitro:init', (nitro) => {
      // After the Markdown files, whose module comes before this one.
      nitro.hooks.hook('prerender:done', () => {
        if (!nitro.options.static) return
        const count = writeSitemap(nuxt.options.rootDir, nitro.options.output.publicDir, process.env.VERCEL_PROJECT_PRODUCTION_URL)
        if (count) nitro.logger.success(`Sitemap with ${count} pages`)
      })
    })
  }
})
