import { mainLanguage } from '#build/blog-languages.mjs'
import { inLanguage } from '../../../../languages.mjs'

// Where the page a reader is on can be read in the other languages of the
// blog. A post or a page says in which languages it exists
// (`useTranslations`); the switch in the header, the offer to a reader whose
// browser asks for another language, and the links for search engines
// (`hreflang`) are made from it. A page that says nothing (a list, a
// category) leads to the home page of the other language: what it lists there
// is not the same. Languages are named by their code here; the address of one
// is made from its folder, which is empty for the main language.

interface Translations {
  // The address the entry was made for, so that it is not taken for another page.
  route: string
  // Address of this page in each language it exists in.
  links: Record<string, string>
}

const useTranslationState = () => useState<Translations>('translations', () => ({ route: '', links: {} }))

/**
 * Says in which other languages the page exists: `paths` is its address
 * there, by language and without the language in it. `path` is its own.
 */
export function useTranslations(paths: () => Record<string, string>, path: () => string) {
  if (!isMultilingual) return
  const route = useRoute()
  const state = useTranslationState()
  const settings = useNuxtData<{ url?: string }>('blog-settings')
  const own = useLanguageCode()
  const addressIn = (code: string, to: string) => inLanguage(to, languageFolderName(code), blogLanguages)

  const links = computed(() => Object.fromEntries(Object.entries(paths()).map(([code, to]) => [code, addressIn(code, to)])))
  watchEffect(() => {
    state.value = { route: route.path, links: links.value }
  })

  // Search engines learn that the versions belong together; each also names itself.
  useHead({
    link: () => {
      const all = { ...links.value, [own.value]: addressIn(own.value, path()) }
      if (Object.keys(all).length < 2) return []
      const entries = Object.entries(all).map(([code, to]) => ({ code, href: canonicalUrl(settings.data.value?.url, to) }))
      const fallback = entries.find(entry => entry.code === mainLanguage) ?? entries[0]
      return [...entries, { code: 'x-default', href: fallback?.href }]
        .filter(entry => entry.href)
        .map(entry => ({ rel: 'alternate', hreflang: entry.code, href: entry.href, key: `alternate-${entry.code}` }))
    }
  })
}

/**
 * Where to go for each other language of the blog: the same page where it
 * exists, the home page of the language otherwise.
 */
export function useLanguageLinks() {
  const route = useRoute()
  const state = useTranslationState()
  const own = useLanguageCode()
  const { locales } = useI18n()

  return computed(() => blogLanguages.filter(code => code !== own.value).map((code) => {
    const same = state.value.route === route.path ? state.value.links[code] : undefined
    const home = languageFolderName(code) ? `/${code}/` : '/'
    return {
      code,
      name: locales.value.find(locale => locale.code === code)?.name ?? code,
      to: same ?? home,
      // The home page of the language.
      home,
      // Whether the link leads to this very page in the other language.
      same: !!same
    }
  }))
}
