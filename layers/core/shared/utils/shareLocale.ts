// The services that show a shared link want the language with a country
// (`de_DE`); a blog only names the language. The country is the one most of
// its readers live in, except where that is not what the blog means.
const COUNTRIES: Record<string, string> = { ar: 'AR', pt: 'PT' }

/** The language of a page as a shared link names it; nothing for one that is not known. */
export function shareLocale(code: string | undefined): string | undefined {
  const base = String(code ?? '').toLowerCase().split('-')[0] ?? ''
  if (!base) return undefined
  try {
    const country = COUNTRIES[base] ?? new Intl.Locale(String(code)).maximize().region
    return country ? `${base}_${country}` : undefined
  }
  catch {
    return undefined
  }
}
