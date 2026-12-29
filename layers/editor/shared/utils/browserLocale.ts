import { preferredLanguage } from '../../../../languages.mjs'

/**
 * The first language of the browser that the editor has texts for: `de-AT`
 * matches `de`. `undefined` if none matches.
 */
export function matchBrowserLocale<T extends string>(languages: readonly string[], available: readonly T[]): T | undefined {
  return preferredLanguage(languages, available)
}
