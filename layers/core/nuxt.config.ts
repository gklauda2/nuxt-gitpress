// Core: blog logic and neutral components. Knows no look of its own, only
// the variables and utility classes that a theme provides.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FURTHER_PUBLIC_LANGUAGES, hasPublicTexts, languagesOfSettings, onlyLanguageOfSettings } from '../../languages.mjs'
import { LANGUAGE_NAMES } from '../../languageNames.mjs'
import blogLanguage from './blogLanguage'

// The languages of the blog, from its settings (see `modules/languages.ts`).
// Nuxt is started in the folder of the blog.
const settingsFile = join(process.cwd(), 'content', 'settings.yml')
const settings = existsSync(settingsFile) ? readFileSync(settingsFile, 'utf8') : ''
const blog = languagesOfSettings(settings)
const only = onlyLanguageOfSettings(settings)

// Only the public site has an address per language.
const prefixed = !!blog.main && process.env.BLOG_ADMIN !== '1'

const LOCALES = [
  { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
  { code: 'de', language: 'de-DE', name: 'Deutsch', file: 'de.json' },
  { code: 'fr', language: 'fr-FR', name: 'Français', file: 'fr.json' },
  { code: 'it', language: 'it-IT', name: 'Italiano', file: 'it.json' },
  { code: 'es', language: 'es-ES', name: 'Español', file: 'es.json' },
  { code: 'nl', language: 'nl-NL', name: 'Nederlands', file: 'nl.json' },
  { code: 'pl', language: 'pl-PL', name: 'Polski', file: 'pl.json' },
  { code: 'pt', language: 'pt-PT', name: 'Português', file: 'pt.json' },
  { code: 'sv', language: 'sv-SE', name: 'Svenska', file: 'sv.json' },
  { code: 'cs', language: 'cs-CZ', name: 'Čeština', file: 'cs.json' },
  // Without a country: with one, dates come in other digits or another calendar.
  { code: 'ar', language: 'ar', name: 'العربية', file: 'ar.json' },
  { code: 'tr', language: 'tr-TR', name: 'Türkçe', file: 'tr.json' },
  { code: 'ro', language: 'ro-RO', name: 'Română', file: 'ro.json' },
  { code: 'he', language: 'he-IL', name: 'עברית', file: 'he.json' },
  { code: 'ja', language: 'ja-JP', name: '日本語', file: 'ja.json' },
  { code: 'zh', language: 'zh-CN', name: '简体中文', file: 'zh.json' },
  // Without a country: Taiwan, Hong Kong and Macau read it.
  { code: 'zh-hant', language: 'zh-Hant', name: '繁體中文', file: 'zh-hant.json' },
  { code: 'ko', language: 'ko-KR', name: '한국어', file: 'ko.json' },
  { code: 'ru', language: 'ru-RU', name: 'Русский', file: 'ru.json' },
  { code: 'uk', language: 'uk-UA', name: 'Українська', file: 'uk.json' },
  { code: 'el', language: 'el-GR', name: 'Ελληνικά', file: 'el.json' },
  // For the administration only: a blog is written in `pt`.
  { code: 'pt-br', language: 'pt-BR', name: 'Português (Brasil)', file: 'pt-br.json' }
]

// Languages a blog can be written in beyond those. Where the public pages
// have no texts in the language they use the English ones; the page is in
// the language of the blog all the same, with its date and direction.
const chosen: string[] = [...blog.languages, only].filter(code => code !== undefined)
const CONTENT_LOCALES = [...new Set<string>([...FURTHER_PUBLIC_LANGUAGES, ...chosen])]
  .filter(code => !LOCALES.some(locale => locale.code === code))
  .map(code => ({
    code,
    language: Intl.getCanonicalLocales(code)[0] ?? code,
    name: LANGUAGE_NAMES[code] ?? code,
    file: hasPublicTexts(code) ? `${code}.json` : 'en.json'
  }))

export default defineNuxtConfig({
  // The first one: the language module reads what it sets.
  modules: [blogLanguage, '@nuxt/ui', '@nuxt/content', '@nuxtjs/i18n'],

  css: [fileURLToPath(new URL('./app/assets/css/base.css', import.meta.url))],

  // No page asks a foreign server for anything by itself: nobody who reads a
  // blog is reported to a third party.
  // - Icons come from the collections installed with the software and are
  //   part of the site. An icon of a collection that is not installed stays
  //   empty instead of being fetched from the service of Iconify, which is
  //   what the module does unless told otherwise.
  // - Fonts are fetched once while the site is built and served by the site
  //   itself (`/_fonts`); a page never links to the service they come from.
  icon: {
    fallbackToApi: false
  },
  fonts: {
    assets: {
      prefix: '/_fonts/'
    }
  },

  // Interface texts. A blog has one language: its settings name it
  // (`language:`), or the site does with `i18n.defaultLocale`,
  // and the public pages are built in it, without language prefixes in the
  // address and without looking at the browser. Each layer brings its texts
  // under `i18n/locales`; texts of the same language are merged.
  i18n: {
    // A blog in several languages has its main language without a prefix and
    // every other one under its own (`/en/…`). The administration
    // has one set of pages and shows them in the language of its user.
    strategy: prefixed ? 'prefix_except_default' : 'no_prefix',
    defaultLocale: blog.main ?? only ?? 'en',
    detectBrowserLanguage: false,
    // Without prefixes all of them are there: the one language of a blog is
    // set by its site, which is not known here.
    locales: [...LOCALES, ...CONTENT_LOCALES].filter(locale => !prefixed || blog.languages.includes(locale.code))
  },

  // The blog has one fixed look per theme, no light/dark switch.
  ui: {
    colorMode: false
  },

  // Nuxt Content builds a throwaway index from the Markdown files. The SQLite
  // built into Node saves a native package for that (Node 22.5 or later).
  content: {
    // Nuxt Content does not know this entry; it only makes these options part
    // of the key it keeps read files under. What is left of a file depends on
    // the languages of the blog (`modules/public-content.ts`), so all are
    // read again when those change.
    build: {
      markdown: { blogLanguages: blog.languages } as object
    },
    experimental: {
      sqliteConnector: 'native'
    }
  },

  // What the static build writes, and what it does about dead links, is in
  // `modules/prerender.ts`.

  // `nuxi generate` leaves a link `dist` to its output in the site folder.
  // Nuxt keeps `.output` out of its file watching but not that link, and
  // with the thousands of pages of a large site behind it the dev server
  // stops answering during start-up. The leading slash ties the entry to
  // the folder of the site: without it, it would also hit the `dist` of
  // every package under `node_modules` there, and Nuxt UI would lose its
  // components without a word.
  ignore: ['/dist', '/dist/**'],

  // The server adds imports for the functions of `shared/utils` to every
  // file that uses one of them, and that includes the bundled files of the
  // app in the build folder, which already carry these functions: the build
  // then fails with "symbol has already been declared". The build folder is
  // only spared this where it lies under `node_modules`, which a freshly
  // copied site (a build at a host) does not have yet.
  nitro: {
    imports: {
      exclude: [/[\\/]\.nuxt[\\/]/]
    }
  },

  // Whoever puts a blog online for the first time reads the log of the build:
  // no warnings there that nobody can do anything about. The editor is one
  // large file by nature, and the timings are of use to developers of plugins.
  vite: {
    build: {
      chunkSizeWarningLimit: 4000,
      rolldownOptions: {
        checks: { pluginTimings: false }
      }
    }
  },

  // A page names its scripts as preloads by default. The browser then fetches
  // them with the same urgency as the stylesheet and the first image, and on
  // a slow connection the text and that image appear later for it. A blog
  // page is readable without its scripts: they are fetched when the browser
  // reaches them at the end of the page, after what the reader sees first.
  hooks: {
    'build:manifest'(manifest) {
      for (const file of Object.values(manifest)) {
        file.preload = false
        file.prefetch = false
      }
    }
  },

  compatibilityDate: '2026-01-01'
})
