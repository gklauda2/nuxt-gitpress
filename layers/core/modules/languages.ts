import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { addTemplate, addTypeTemplate, defineNuxtModule, useLogger } from 'nuxt/kit'
import { languagesOfSettings, unknownLanguagesOfSettings } from '../../../languages.mjs'

// A blog in several languages. `languages:` in `settings.yml` names them (see
// `languages.mjs` of the package). The main language keeps the addresses and
// the folders a blog with one language has; every other language has a
// prefix (`/en/…`) and a folder of its own (`content/en/…`). The routes get
// the prefix from the language module, which `nuxt.config.ts` of this layer
// sets up from the same entry; here the pages get the list as
// `#build/blog-languages.mjs`.
//
// The static site cannot ask a reader for a language before it answers, so
// an address always shows the language it names. A reader whose browser asks
// for another one is offered it on the page (`LanguageOffer.vue`).
const SOFTWARE = fileURLToPath(new URL('../../', import.meta.url)).replace(/\\/g, '/')

export default defineNuxtModule({
  meta: { name: 'blog-languages' },

  setup(_options, nuxt) {
    const file = join(nuxt.options.rootDir, 'content', 'settings.yml')
    const text = existsSync(file) ? readFileSync(file, 'utf8') : ''
    const { languages, main } = languagesOfSettings(text)

    const unknown = unknownLanguagesOfSettings(text)
    if (unknown.length) useLogger('plainpress').warn(`content/settings.yml names languages the software does not know, they are left out: ${unknown.join(', ')}`)

    // Languages the site brings itself, with texts for the administration as well.
    const added = nuxt.options._layers
      .filter(layer => !layer.cwd.replace(/\\/g, '/').startsWith(SOFTWARE))
      .flatMap(layer => (layer.config as { i18n?: { locales?: Array<string | { code: string }> } }).i18n?.locales ?? [])
      .map(locale => typeof locale === 'string' ? locale : locale.code)

    addTemplate({
      filename: 'blog-languages.mjs',
      getContents: () => `/** @type {string[]} */\nexport const languages = ${JSON.stringify(languages)}\n/** @type {string} */\nexport const mainLanguage = ${JSON.stringify(main ?? '')}\n/** @type {string[]} */\nexport const addedLanguages = ${JSON.stringify([...new Set(added)])}\n`
    })
    addTypeTemplate({
      filename: 'types/blog-languages.d.ts',
      getContents: () => `declare module '#build/blog-languages.mjs' {\n  export const languages: string[]\n  export const mainLanguage: string\n  export const addedLanguages: string[]\n}\n`
    })

    if (!main) return

    nuxt.hook('prerender:routes', ({ routes }) => {
      if (!nuxt.options.nitro.static) return
      for (const language of languages) {
        if (language === main) continue
        routes.add(`/${language}/`)
        routes.add(`/${language}/search/`)
      }
    })
  }
})
