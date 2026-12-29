import type { LocationQueryRaw } from 'vue-router'
import { languageFolder, textDirection } from '../../../../languages.mjs'

/**
 * Which language of the blog a screen of the administration works on. The
 * address says so (`?lang=en`); without it, it is the main language. A
 * screen is built anew when the language changes, so this is a plain value.
 *
 * A blog with one language has no code and no folder: everything is empty.
 */
export function useEditingLanguage() {
  const route = useRoute()
  const wanted = String(route.query.lang ?? '')
  const main = blogLanguages[0] ?? ''
  const code = isMultilingual && blogLanguages.includes(wanted) ? wanted : main
  const folder = code ? languageFolderName(code) : ''

  // The parts of the public site the administration shows (the preview) read
  // the language from here.
  if (isMultilingual) useState('content-language', () => code).value = code

  // A blog with one language names it as the default locale.
  const textLanguage = code || useNuxtApp().$i18n.defaultLocale

  /** The folder of a kind of content in a language, below the content folder: `en/posts`. */
  const dirOf = (dir: string, language = code) => languageFolder(language ? languageFolderName(language) : '', dir)

  /** The query that makes an address of the administration work on a language. */
  const queryOf = (language: string): LocationQueryRaw => (language && language !== main ? { lang: language } : {})

  return {
    /** The language of the texts and the direction it is written in, for the fields they are written in. */
    textLanguage,
    direction: textDirection(textLanguage),
    multilingual: isMultilingual,
    languages: blogLanguages,
    main,
    code,
    folder,
    isMain: code === main,
    /** Every language but the one worked on. */
    others: blogLanguages.filter(language => language !== code),
    dirOf,
    queryOf
  }
}
