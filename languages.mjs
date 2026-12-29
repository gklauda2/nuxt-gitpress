// Which languages a blog is written in. A blog has one language unless
// `languages:` in `content/settings.yml` names several. Then the main language
// stays where a blog with one language has everything (files directly under
// `content/`, addresses without a prefix), every other language has a folder
// (`content/en/…`) and a prefix (`/en/…`) of its name, and the same file name
// in two folders is the same text in two languages. Kept
// free of anything but text, so that the build, the editor and the tests
// share it.

/** The languages the whole interface is translated into, the administration included. */
export const INTERFACE_LANGUAGES = ['en', 'de', 'fr', 'it', 'es', 'nl', 'pl', 'pt', 'sv', 'cs', 'ar']

/**
 * The languages a blog can be written in: those the texts of the public pages
 * exist in ("Read more", "Search"). More than the administration speaks.
 */
export const CONTENT_LANGUAGES = [...INTERFACE_LANGUAGES, 'ro', 'tr', 'vi']

const RIGHT_TO_LEFT = new Set(['ar', 'ckb', 'dv', 'fa', 'he', 'ps', 'sd', 'ug', 'ur', 'yi'])

/**
 * Which of the configured languages the administration can speak: all but
 * those that ship with the texts of the public pages only (`ro`, `tr`, `vi`),
 * even if a site brings the rest. Any other language a site has added counts,
 * because its texts are the site's own.
 *
 * @template {string} Code
 * @param {readonly Code[]} configured
 * @returns {Code[]}
 */
export function administrationLanguages(configured) {
  return configured.filter(code => INTERFACE_LANGUAGES.includes(code) || !CONTENT_LANGUAGES.includes(code))
}

/**
 * The direction a language is written in. The code may carry a country (`ar-EG`).
 * @returns {'ltr' | 'rtl'}
 */
export function textDirection(language) {
  return RIGHT_TO_LEFT.has(String(language ?? '').toLowerCase().split('-')[0]) ? 'rtl' : 'ltr'
}

// Arabic letters and digits in Latin ones, for addresses and file names. The
// short vowels are not written in Arabic, so they are missing here as well.
const LATIN = Object.fromEntries([
  'ا=a أ=a إ=i آ=a ٱ=a ب=b ت=t ث=th ج=j ح=h خ=kh د=d ذ=dh ر=r ز=z س=s ش=sh ص=s ض=d ط=t ظ=z ع=a غ=gh',
  'ڤ=v ٹ=t ڈ=d ڑ=r ڕ=r ڵ=l ں=n ہ=h ھ=h ۂ=h ۀ=h ۃ=a ە=a ے=y ۓ=y ې=e ێ=e ۆ=o ۇ=u ۈ=u ۋ=v ګ=g ڭ=ng',
  'ټ=t ډ=d ړ=r ږ=g ښ=sh ځ=z څ=s ڼ=n ۍ=y ٻ=b ڀ=bh ٺ=th ٽ=t ٿ=th ڦ=ph ڄ=j ڃ=ny ڇ=ch ڌ=dh ڊ=d ڏ=d ڙ=r ڪ=k ڳ=g ڱ=ng ڻ=n',
  'ف=f ق=q ك=k ل=l م=m ن=n ه=h ة=a و=w ي=y ى=a ئ=y ؤ=w ء= پ=p چ=ch ژ=zh ک=k گ=g ی=y',
  '٠=0 ١=1 ٢=2 ٣=3 ٤=4 ٥=5 ٦=6 ٧=7 ٨=8 ٩=9 ۰=0 ۱=1 ۲=2 ۳=3 ۴=4 ۵=5 ۶=6 ۷=7 ۸=8 ۹=9'
].join(' ').split(' ').map(pair => pair.split('=')))

/**
 * Arabic text in Latin letters: `أخبار المدينة` → `akhbar almdyna`. An
 * address keeps to a–z, because browsers and messengers turn every other
 * letter into a row of percent signs. Other text stays as it is.
 */
export function latinLetters(text) {
  return String(text)
    // One form for every letter: text copied from a PDF brings the joined
    // shapes as characters of their own, other text letter and hamza apart.
    .replace(/[\u0600-\u06ff\ufb50-\ufdff\ufe70-\ufefc]+/g, word => word.normalize('NFKC'))
    // Vowel signs and the stroke that only stretches a word.
    .replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670]/g, '')
    .replace(/[\u0621-\u06f9]/g, char => LATIN[char] ?? char)
}

const UMLAUTS = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }

/** A name as part of an address: a–z, digits and hyphens. Empty if nothing of it can be written that way. */
export function addressPart(text) {
  return latinLetters(text)
    .toLowerCase()
    .replace(/[äöüß]/g, char => UMLAUTS[char])
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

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
