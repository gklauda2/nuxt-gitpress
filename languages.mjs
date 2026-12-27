// Which languages a blog is written in. A blog has one language unless
// `languages:` in `content/settings.yml` names several. Then the main language
// stays where a blog with one language has everything (files directly under
// `content/`, addresses without a prefix), every other language has a folder
// (`content/en/…`) and a prefix (`/en/…`) of its name, and the same file name
// in two folders is the same text in two languages. Kept
// free of anything but text, so that the build, the editor and the tests
// share it.

/** The languages the whole interface is translated into, the administration included. */
export const INTERFACE_LANGUAGES = ['en', 'de', 'fr', 'it', 'es', 'nl', 'pl', 'pt', 'sv', 'cs']

/**
 * The languages a blog can be written in: those the texts of the public pages
 * exist in ("Read more", "Search"). More than the administration speaks.
 */
export const CONTENT_LANGUAGES = [...INTERFACE_LANGUAGES, 'ro', 'tr', 'vi']

const KNOWN = new Set(CONTENT_LANGUAGES)

/** The value of a top-level key in the text of a YAML file, as written. */
function scalarOf(text, key) {
  const match = new RegExp(`^${key}:[ \\t]*(?:"([^"\\n]*)"|'([^'\\n]*)'|([^\\s#\\[]+))[ \\t]*(?:#.*)?$`, 'm').exec(text)
  return (match?.[1] ?? match?.[2] ?? match?.[3] ?? '').trim() || undefined
}

/** The entries of a top-level list, written in one line (`[de, en]`) or one entry per line. */
function listOf(text, key) {
  const inline = new RegExp(`^${key}:[ \\t]*\\[([^\\]\\n]*)\\]`, 'm').exec(text)
  if (inline) return inline[1].split(',').map(entry => entry.trim().replace(/^(["'])(.*)\1$/, '$2')).filter(Boolean)

  const block = new RegExp(`^${key}:[ \\t]*(?:#.*)?\\r?\\n((?:[ \\t]*-[ \\t]*.*(?:\\r?\\n|$))+)`, 'm').exec(text)
  if (!block) return []
  return block[1].split(/\r?\n/)
    .map(line => /^[ \t]*-[ \t]*(.*?)[ \t]*(?:#.*)?$/.exec(line)?.[1]?.replace(/^(["'])(.*)\1$/, '$2') ?? '')
    .filter(Boolean)
}

/**
 * The languages of a blog from the text of its `settings.yml`, without
 * reading the rest of the file: the build needs them before anything can
 * parse YAML.
 *
 * `languages` is empty for a blog with one language, which keeps its files
 * directly under `content/` and its addresses without a prefix. Otherwise it
 * holds at least two, the main language first. The main language is the one
 * `language:` names, or the first of the list.
 */
export function languagesOfSettings(text) {
  const source = String(text ?? '')
  const listed = [...new Set(listOf(source, 'languages').map(code => code.toLowerCase()))].filter(code => KNOWN.has(code))
  if (listed.length < 2) return { languages: [], main: undefined }

  const named = scalarOf(source, 'language')?.toLowerCase()
  const main = named && listed.includes(named) ? named : listed[0]
  return { languages: [main, ...listed.filter(code => code !== main)], main }
}

/** The folder under `content/` that holds the files of a language; `content/` itself for a blog with one. */
export function languageFolder(language, folder) {
  return language ? `${language}/${folder}` : folder
}

/**
 * An address of the site in a language: `/about/` becomes `/en/about/`.
 * Addresses of other sites, of files (`/uploads/a.jpg`, `/feed.xml`) and
 * those that already name a language of the blog stay as they are.
 */
export function inLanguage(path, language, languages = []) {
  if (!language || typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) return path
  const cut = path.search(/[?#]/)
  const plain = cut === -1 ? path : path.slice(0, cut)
  if (/\.[a-z0-9]*[a-z][a-z0-9]*$/i.test(plain)) return path
  const first = plain.split('/')[1]
  if (languages.includes(first)) return path
  return `/${language}${path}`
}

/** The language an address of the site is in, and the address without it. */
export function splitLanguage(path, languages = []) {
  const match = /^\/([a-z]{2})(\/.*|$)/.exec(String(path ?? ''))
  if (!match || !languages.includes(match[1])) return { language: undefined, path }
  return { language: match[1], path: match[2] || '/' }
}

/**
 * Which language of the blog a reader's browser asks for: the first of the
 * browser's languages (`navigator.languages`) the blog is written in.
 */
export function preferredLanguage(wanted, languages) {
  for (const tag of wanted ?? []) {
    const code = String(tag).toLowerCase().split('-')[0]
    if (languages.includes(code)) return code
  }
  return undefined
}
