// The services that show a shared link want the language with a country
// (`de_DE`); a blog only names the language. These are the languages a blog
// can be written in.
const SHARE_LOCALES: Record<string, string> = { en: 'en_US', de: 'de_DE', cs: 'cs_CZ', es: 'es_ES', fr: 'fr_FR', it: 'it_IT', nl: 'nl_NL', pl: 'pl_PL', pt: 'pt_PT', sv: 'sv_SE', ro: 'ro_RO', tr: 'tr_TR', vi: 'vi_VN', ar: 'ar_AR', he: 'he_IL', ja: 'ja_JP' }

/** The language of a page as a shared link names it; nothing for one that is not known. */
export function shareLocale(code: string | undefined): string | undefined {
  return SHARE_LOCALES[String(code).slice(0, 2).toLowerCase()]
}
