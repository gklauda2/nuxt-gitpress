import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { addServerHandler, addServerTemplate, addTemplate, addTypeTemplate, createResolver, defineNuxtModule, useLogger } from 'nuxt/kit'
import { languagesOfSettings, onlyLanguageOfSettings } from '../../../languages.mjs'
import { readYaml } from '../build/readYaml'
import { feedPath, siteBase } from '../shared/utils/filePath'
import { resolvePermalinks } from '../shared/utils/permalinks'

// The feeds of the public site, one per language (`server/feed/handler.ts`).
// The pages learn through `#build/blog-feed.mjs` whether there is one: a feed
// is read outside of the site and needs its full address, from the settings
// (`url`) or from the host that builds it. Without either there is none.
export default defineNuxtModule({
  meta: { name: 'blog-feed' },

  setup(_options, nuxt) {
    const { resolve } = createResolver(import.meta.url)
    const file = join(nuxt.options.rootDir, 'content', 'settings.yml')
    const text = existsSync(file) ? readFileSync(file, 'utf8').replace(/^\uFEFF/, '') : ''
    const settings = readYaml(text) ?? {}

    const publicSite = process.env.BLOG_ADMIN !== '1'
    const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
    const base = siteBase(String(settings.url ?? '')) ?? siteBase(host ? `https://${host}` : undefined) ?? ''
    // The development server knows its own address.
    const hasFeed = publicSite && (nuxt.options.dev || !!base)

    addTemplate({
      filename: 'blog-feed.mjs',
      getContents: () => `export const hasFeed = ${JSON.stringify(hasFeed)}\n`
    })
    addTypeTemplate({
      filename: 'types/blog-feed.d.ts',
      getContents: () => `declare module '#build/blog-feed.mjs' {\n  export const hasFeed: boolean\n}\ndeclare module '#blog-feed' {\n  export const feedBase: string\n  export const postPattern: string\n  export const languages: string[]\n  export const mainLanguage: string\n  export const onlyLanguage: string\n}\n`
    }, { nuxt: true, nitro: true })

    if (!hasFeed) {
      if (publicSite && !nuxt.options._prepare) useLogger('blog').info('No feed is written: the settings name no address of the site (`url`).')
      return
    }

    const { languages, main } = languagesOfSettings(text)
    const only = onlyLanguageOfSettings(text) ?? String((nuxt.options as { i18n?: { defaultLocale?: string } }).i18n?.defaultLocale ?? 'en')
    addServerTemplate({
      filename: '#blog-feed',
      getContents: () => Object.entries({
        feedBase: base,
        postPattern: resolvePermalinks(settings.permalinks).permalinks.post,
        languages,
        mainLanguage: main ?? '',
        onlyLanguage: only
      }).map(([name, value]) => `export const ${name} = ${JSON.stringify(value)}`).join('\n')
    })

    const paths = (languages.length ? languages.map(code => (code === main ? '' : code)) : [''])
      .map(folder => feedPath(folder ?? ''))
      // A file the blog brings under this address stays.
      .filter(path => !existsSync(join(nuxt.options.rootDir, 'public', path)))
    for (const route of paths) addServerHandler({ route, handler: resolve('../server/feed/handler') })

    nuxt.hook('prerender:routes', ({ routes }) => {
      if (!nuxt.options.nitro.static) return
      for (const path of paths) routes.add(path)
    })
  }
})
