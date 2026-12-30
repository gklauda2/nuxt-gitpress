import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'
import { languagesOfSettings } from '../../../languages.mjs'
import { resolvePermalinks } from '../shared/utils/permalinks'
import { forwardingPage, hasShortAddresses } from '../shared/utils/shortAddress'
import { readYaml } from '../build/readYaml'

// Writes a small page for the number of each post (`/123/`), which leads to
// its address (`/123/my-post/`). Written after the build and straight from what
// was built, not as rules of the router: those would be sent to every reader.
// `/?p=123` is sent on to it by `plugins/short-address.client.ts`.

/** A page for every folder with a number that holds a post. Returns how many. */
export function writeShortAddresses(publicDir: string, folders: string[], baseURL = '/'): number {
  let written = 0
  for (const folder of folders) {
    const dir = join(publicDir, folder)
    if (!existsSync(dir)) continue
    for (const id of readdirSync(dir)) {
      if (!/^\d+$/.test(id) || existsSync(join(dir, id, 'index.html'))) continue
      const posts = readdirSync(join(dir, id), { withFileTypes: true }).filter(entry => entry.isDirectory() && existsSync(join(dir, id, entry.name, 'index.html')))
      // An old name of the post that is still linked somewhere was built as
      // well. Its own address is the one with a Markdown file beside it.
      const post = posts.length > 1 ? posts.find(entry => existsSync(join(dir, id, `${entry.name}.md`))) : posts[0]
      if (!post) continue
      const path = [folder, id, post.name].filter(Boolean).map(encodeURIComponent).join('/')
      writeFileSync(join(dir, id, 'index.html'), forwardingPage(`${baseURL}${path}/`))
      written++
    }
  }
  return written
}

export default defineNuxtModule({
  meta: { name: 'blog-short-addresses' },

  setup(_options, nuxt) {
    if (process.env.BLOG_ADMIN === '1' || nuxt.options.dev || !nuxt.options.nitro.static) return
    const file = join(nuxt.options.rootDir, 'content', 'settings.yml')
    const raw = existsSync(file) ? readFileSync(file, 'utf8').replace(/^\uFEFF/, '') : ''
    if (!hasShortAddresses(resolvePermalinks(readYaml(raw)?.permalinks).permalinks.post)) return

    const { languages, main } = languagesOfSettings(raw) as { languages: string[], main?: string }
    const folders = ['', ...languages.filter(code => code !== main)]
    nuxt.hook('nitro:init', (nitro) => {
      nitro.hooks.hook('prerender:done', () => {
        if (!nitro.options.static) return
        const count = writeShortAddresses(nitro.options.output.publicDir, folders, nitro.options.baseURL)
        nitro.logger.success(`${count} short addresses`)
      })
    })
  }
})
