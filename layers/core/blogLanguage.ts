import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineNuxtModule, useLogger } from 'nuxt/kit'
import { hasPublicTexts, isBlogLanguage, languagesOfSettings, onlyLanguageOfSettings } from '../../languages.mjs'

// The language chosen in the administration (`content/settings.yml`) wins over
// `i18n.defaultLocale` in the configuration of the site, which nobody who
// only knows the administration ever sees. A configuration cannot overrule
// the one that extends it, so this is a module; it stands before the
// language module, and outside `modules/`, whose files come after it.
export default defineNuxtModule({
  meta: { name: 'blog-language' },

  setup(_options, nuxt) {
    const file = join(nuxt.options.rootDir, 'content', 'settings.yml')
    const text = existsSync(file) ? readFileSync(file, 'utf8') : ''
    const language = languagesOfSettings(text).main ?? onlyLanguageOfSettings(text)
    const options = nuxt.options as unknown as { i18n?: { defaultLocale?: string, locales?: Array<string | { code: string }> } }
    if (!language) {
      // The configuration of the core is made before that of the site is
      // known, so it cannot prepare a language only the site names.
      const code = options.i18n?.defaultLocale ?? ''
      const known = (options.i18n?.locales ?? []).some(locale => (typeof locale === 'string' ? locale : locale.code) === code)
      if (!known && isBlogLanguage(code) && !hasPublicTexts(code)) {
        useLogger('plainpress').warn(`The software has no texts in "${code}". Write "language: ${code}" into content/settings.yml instead of i18n.defaultLocale: then the few fixed texts are English.`)
      }
      return
    }
    const named = options.i18n?.defaultLocale
    if (named && named !== language) useLogger('plainpress').info(`The blog is in "${language}", as content/settings.yml says; i18n.defaultLocale ("${named}") does not count.`)
    options.i18n = { ...options.i18n, defaultLocale: language }
  }
})
