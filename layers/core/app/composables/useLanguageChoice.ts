// Which language a reader has decided for, kept in their browser. Without it
// a reader whose browser asks for another language is offered that language
// (`LanguageOffer.vue`); with it nobody is asked again.
const STORAGE_KEY = 'blog:language'

export function useLanguageChoice() {
  /** The language decided for; nothing if the reader has not been asked or the browser keeps nothing. */
  function chosen(): string | undefined {
    try {
      return localStorage.getItem(STORAGE_KEY) ?? undefined
    }
    catch {
      // A browser that keeps nothing would ask on every page: it is not asked at all.
      return 'unknown'
    }
  }

  function remember(language: string) {
    try {
      localStorage.setItem(STORAGE_KEY, language)
    }
    catch {
      // Nothing to keep it in.
    }
  }

  return { chosen, remember }
}
