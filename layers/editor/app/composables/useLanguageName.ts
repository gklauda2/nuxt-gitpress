import { LANGUAGE_NAMES } from '../../../../languageNames.mjs'

/** The name of a language in the language of the interface, as a heading or label. */
export function useLanguageName() {
  const interfaceLanguage = useInterfaceLanguage()
  const names = computed(() => new Intl.DisplayNames([interfaceLanguage.value], { type: 'language' }))
  return (code: string) => {
    // Not every browser knows every language: then its own name does.
    const known = names.value.of(code)
    const name = known && known.toLowerCase() !== code ? known : LANGUAGE_NAMES[code] ?? code
    return name.charAt(0).toUpperCase() + name.slice(1)
  }
}
