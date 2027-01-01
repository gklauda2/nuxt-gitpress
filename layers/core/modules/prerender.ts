import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'
import { languageFolder, languagesOfSettings } from '../../../languages.mjs'
import { createIndex, close as closePagefind } from 'pagefind'

// What the static build of the public site writes. It starts at the home
// page and follows every link: the list pages lead to all posts, the posts to
// their categories and tags, the paginations to the further pages.
export default defineNuxtModule({
  meta: { name: 'blog-prerender' },

  setup(_options, nuxt) {
    // A static page that neither the menu nor a text links to would not be
    // found that way, although it has an address. The pages are therefore
    // named here: one file under content/pages is one address, in the form
    // the links of the site use (with the closing slash).
    nuxt.hook('prerender:routes', ({ routes }) => {
      if (!nuxt.options.nitro.static) return
      const content = join(nuxt.options.rootDir, 'content')
      const settings = join(content, 'settings.yml')
      const { languages, main } = languagesOfSettings(existsSync(settings) ? readFileSync(settings, 'utf8') : '')
      // A blog in several languages has the pages of every language but the
      // main one in its folder and under its prefix.
      for (const language of languages.length ? languages.map(code => (code === main ? '' : code)) : ['']) {
        const dir = join(content, ...languageFolder(language, 'pages').split('/'))
        if (!existsSync(dir)) continue
        for (const file of readdirSync(dir)) {
          if (!file.endsWith('.md')) continue
          // A draft has no address: naming it here would fail the build.
          const text = readFileSync(join(dir, file), 'utf8').replace(/^\uFEFF/, '')
          const head = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? ''
          if (/^draft:\s*true\s*(?:#.*)?$/m.test(head)) continue
          // The page may carry another name in its address than its file (`slug:`).
          const own = /^slug:[ \t]*(['"]?)([a-z0-9-]+)\1[ \t]*(?:#.*)?$/m.exec(head)?.[2]
          routes.add(`${language ? `/${language}` : ''}/${own || file.slice(0, -'.md'.length)}/`)
        }
      }
    })

    // The build also follows the links in the text of posts. A link there
    // that leads nowhere (a mistyped address, an external address written
    // without `https://`) answers with 404, and Nuxt would abort the whole
    // build for it: one dead link in an old post, and no save gets published
    // any more. Such links are skipped and listed at the end instead.
    // Everything else still fails the build: any other error, and a 404 on a
    // route the configuration names itself.
    nuxt.hook('nitro:init', (nitro) => {
      const deadLinks: string[] = []

      nitro.hooks.hook('prerender:generate', (route) => {
        if (route.error?.statusCode !== 404 || nitro.options.prerender.routes.includes(route.route)) return
        deadLinks.push(route.route)
        route.error = undefined
        route.skip = true
      })

      // Nuxt lists the pages that carry their data with them by their names, and
      // looks for the encoded address in that list: a category named お知らせ
      // is never found, and the browser fetches the whole content instead. So
      // the list, written right after this, gets both forms.
      nitro.hooks.hook('rollup:before', () => {
        const routes = nitro._prerenderedRoutes ?? []
        for (const route of [...routes]) {
          if (route.error || route.route.includes('%') || !route.route.endsWith('/_payload.json')) continue
          const encoded = encodeURI(route.route)
          // Without its file: there is none of that name to be delivered.
          if (encoded !== route.route) routes.push({ route: encoded })
        }
      })

      // The search index. Pagefind reads the written pages and puts its index
      // next to them, cut into small files: a search loads the few that
      // belong to the word, however large the archive grows. Only what is
      // marked `data-pagefind-body` is read (the single view of a post, a
      // static page), so no post is found a second time on a list page.
      nitro.hooks.hook('prerender:done', async () => {
        if (!nitro.options.static) return
        const publicDir = nitro.options.output.publicDir
        const { index, errors } = await createIndex()
        if (!index) throw new Error(`The search index could not be created: ${errors.join(', ')}`)
        const added = await index.addDirectory({ path: publicDir })
        const written = await index.writeFiles({ outputPath: join(publicDir, 'pagefind') })
        await closePagefind()
        // Pagefind also writes its own search windows; the site has one.
        for (const file of readdirSync(join(publicDir, 'pagefind'))) {
          if (/-ui\.(js|css)$|^pagefind-highlight\.js$/.test(file)) rmSync(join(publicDir, 'pagefind', file))
        }
        const failed = [...added.errors, ...written.errors]
        if (failed.length) throw new Error(`The search index could not be written: ${failed.join(', ')}`)
        nitro.logger.success(`Search index over ${added.page_count} pages`)
      })

      nitro.hooks.hook('prerender:done', () => {
        if (!deadLinks.length) return
        const shown = deadLinks.slice(0, 20).map(link => `  ${link}`).join('\n')
        const more = deadLinks.length > 20 ? `\n  … and ${deadLinks.length - 20} more` : ''
        nitro.logger.warn(`${deadLinks.length} links on the site lead to pages that do not exist and were skipped:\n${shown}${more}`)
      })
    })
  }
})
