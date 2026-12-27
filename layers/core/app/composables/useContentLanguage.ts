import { languages as configured, mainLanguage as configuredMain } from '#build/blog-languages.mjs'
import { inLanguage } from '../../../../languages.mjs'

// A blog in several languages (see `modules/languages.ts`)
//
// The main language has what a blog with one language has: its files
// directly under `content/`, its addresses without a prefix. Every other
// language has a folder (`content/en/…`) and a prefix (`/en/…`) of its name.
// So two things are told apart here: the *code* of a language (`de`, `en`)
// and its *folder*, which is empty for the main language and the code for
// the others. Folders and prefixes are made from the folder.
//
// On the public site the address says which language a page is in, and the
// language module makes it the locale. The administration has no address per
// language: there the language whose content is shown is a state of its own,
// which the editor sets.

// Typed here: the file is generated, and for a blog with one language its list
// is empty, which says nothing about what it holds.
const languages: string[] = configured
const mainLanguage: string = configuredMain

/** Whether the blog is written in several languages. */
export const isMultilingual = languages.length > 1

/** The languages of the blog, the main one first; empty for a blog with one. */
export const blogLanguages = languages

/** The folder and prefix of a language: nothing for the main one. */
export const languageFolderName = (code: string) => (code === mainLanguage ? '' : code)

/** The folders of all languages but the given one, with their codes. */
export function otherLanguages(code: string) {
  return languages.filter(other => other !== code).map(other => ({ code: other, folder: languageFolderName(other) }))
}

/** The code of the language the page is in; empty for a blog with one language. */
export function useLanguageCode(): Ref<string> {
  if (!isMultilingual) return ref('')
  const { locale, strategy } = useI18n()
  if (strategy !== 'no_prefix') return computed(() => (languages.includes(locale.value) ? locale.value : mainLanguage))
  return useState('content-language', () => mainLanguage)
}

/**
 * The folder of the language the page is in: the name of its folder under
 * `content/` and of its prefix. Empty for the main language and for a blog
 * with one.
 */
export function useContentLanguage(): Ref<string> {
  const code = useLanguageCode()
  return computed(() => languageFolderName(code.value))
}

/** Puts an address of the site into the language of the page: `/about/` → `/en/about/`. */
export function useSitePath() {
  const folder = useContentLanguage()
  const { strategy } = useI18n()
  const prefixed = isMultilingual && strategy !== 'no_prefix'
  return (path: string) => (prefixed ? inLanguage(path, folder.value, languages) : path)
}
