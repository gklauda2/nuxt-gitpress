import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { addTemplate, addTypeTemplate, defineNuxtModule } from 'nuxt/kit'
import { languagesOfSettings } from '../../../languages.mjs'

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
export default defineNuxtModule({
  meta: { name: 'blog-languages' },

  setup(_options, nuxt) {
    const file = join(nuxt.options.rootDir, 'content', 'settings.yml')
    const { languages, main } = languagesOfSettings(existsSync(file) ? readFileSync(file, 'utf8') : '')

    addTemplate({
      filename: 'blog-languages.mjs',
      getContents: () => `/** @type {string[]} */\nexport const languages = ${JSON.stringify(languages)}\n/** @type {string} */\nexport const mainLanguage = ${JSON.stringify(main ?? '')}\n`
    })
    addTypeTemplate({
      filename: 'types/blog-languages.d.ts',
      getContents: () => `declare module '#build/blog-languages.mjs' {\n  export const languages: string[]\n  export const mainLanguage: string\n}\n`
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
