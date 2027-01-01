// Which languages a blog is written in. A blog has one language unless
// `languages:` in `content/settings.yml` names several. Then the main language
// stays where a blog with one language has everything (files directly under
// `content/`, addresses without a prefix), every other language has a folder
// (`content/en/…`) and a prefix (`/en/…`) of its name, and the same file name
// in two folders is the same text in two languages. Kept
// free of anything but text, so that the build, the editor and the tests
// share it.

import { LANGUAGE_NAMES } from './languageNames.mjs'

/** The languages the whole interface is translated into, the administration included. */
export const INTERFACE_LANGUAGES = ['en', 'de', 'fr', 'it', 'es', 'nl', 'pl', 'pt', 'sv', 'cs', 'ar', 'tr', 'ro', 'he', 'ja', 'zh', 'zh-hant', 'ko', 'ru', 'uk', 'el', 'pt-br']

/**
 * Further languages the texts of the public pages exist in ("Read more",
 * "Search"). A blog can be written in any language of `languageNames.mjs`; in
 * those that are in neither list these texts are English.
 */
export const FURTHER_PUBLIC_LANGUAGES = [
  'bg', 'bn', 'ca', 'da', 'et', 'fa', 'fi', 'hi', 'hr', 'hu', 'id', 'ku', 'lt', 'lv',
  'nb', 'sk', 'sl', 'sq', 'sr', 'th', 'ur', 'vi'
]

/** Whether a blog can be written in the language. */
export function isBlogLanguage(code) {
  return Object.hasOwn(LANGUAGE_NAMES, code)
}

/** Whether the public pages have their texts in the language; otherwise they are English. */
export function hasPublicTexts(code) {
  return INTERFACE_LANGUAGES.includes(code) || FURTHER_PUBLIC_LANGUAGES.includes(code)
}

const RIGHT_TO_LEFT = new Set(['ar', 'ckb', 'dv', 'fa', 'he', 'ps', 'sd', 'ug', 'ur', 'yi'])

/**
 * Which of the configured languages the administration can speak: its own and
 * those the site has added (`added`). The rest is there for the blog and has
 * the texts of the public pages at most.
 *
 * @template {string} Code
 * @param {readonly Code[]} configured
 * @param {readonly string[]} [added]
 * @returns {Code[]}
 */
export function administrationLanguages(configured, added = []) {
  return configured.filter(code => INTERFACE_LANGUAGES.includes(code) || added.includes(code))
}

/**
 * The language a page names in its head. Kurdish says `kmr` there, Kurmanji
 * in Latin letters: browsers and the style sheets of Tailwind take `ku` for
 * a language written from right to left and would mirror half of the page.
 */
export function pageLanguage(code) {
  return code === 'ku' ? 'kmr' : code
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

// Hebrew letters, likewise without the vowels.
const HEBREW = Object.fromEntries('א=a ב=b ג=g ד=d ה=h ו=v ז=z ח=h ט=t י=y כ=k ך=k ל=l מ=m ם=m נ=n ן=n ס=s ע=a פ=p ף=f צ=ts ץ=ts ק=k ר=r ש=sh ת=t'.split(' ').map(pair => pair.split('=')))

// Cyrillic and Greek letters. One table for all languages written in them, so
// a letter that is read differently (`г`, `и`) has its most common form.
const CYRILLIC = Object.fromEntries([
  'а=a б=b в=v г=g ґ=g д=d е=e ё=e є=ie ж=zh з=z и=i і=i ї=i й=i к=k л=l м=m н=n о=o п=p р=r с=s т=t у=u ф=f х=kh ц=ts ч=ch ш=sh щ=shch',
  'ъ= ы=y ь= э=e ю=yu я=ya ў=u ђ=dj ѓ=g ј=j љ=lj њ=nj ћ=c ќ=k џ=dz ѕ=dz ә=a ғ=g қ=q ң=ng ө=o ұ=u ү=u һ=h ҳ=h ҷ=j ӣ=i ӯ=u җ=j'
].join(' ').split(' ').map(pair => pair.split('=')))
const GREEK = Object.fromEntries('α=a β=v γ=g δ=d ε=e ζ=z η=i θ=th ι=i κ=k λ=l μ=m ν=n ξ=x ο=o π=p ρ=r σ=s ς=s τ=t υ=y φ=f χ=ch ψ=ps ω=o'.split(' ').map(pair => pair.split('=')))

/**
 * Text in Latin letters, where a script has them: `أخبار المدينة` → `akhbar almdyna`. An
 * address keeps to a–z, because browsers and messengers turn every other
 * letter into a row of percent signs. Other text stays as it is.
 */
export function latinLetters(text) {
  return String(text)
    // One form for every letter: text copied from a PDF brings the joined
    // shapes as characters of their own, other text letter and hamza apart.
    .replace(/[\u0590-\u06ff\ufb1d-\ufdff\ufe70-\ufefc]+/g, word => word.normalize('NFKC'))
    // Vowel signs and the stroke that only stretches a word.
    .replace(/[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7\u0610-\u061a\u0640\u064b-\u065f\u0670]/g, '')
    // The marks of Hebrew abbreviations stand inside a word.
    .replace(/(?<=[\u05d0-\u05ea])[\u05f3\u05f4"'](?=[\u05d0-\u05ea])/g, '')
    .replace(/[\u05d0-\u05ea]/g, char => HEBREW[char])
    .replace(/[\u0621-\u06f9]/g, char => LATIN[char] ?? char)
}

// Letters that do not fall apart into a plain one and a mark.
const LETTERS = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', ı: 'i', ł: 'l', ø: 'o', æ: 'ae', œ: 'oe', đ: 'd', ð: 'd', þ: 'th', ħ: 'h', ŋ: 'n', ə: 'e', ɛ: 'e', ɔ: 'o', ŧ: 't', ɓ: 'b', ɗ: 'd', ƙ: 'k', ƴ: 'y' }

// What stays of the scripts that have no table above: letters, the vowel
// signs that belong to them, and digits. In Japanese and Chinese how a sign
// is read depends on the word; for the others nobody has written a table.
const BESIDE_SIGNS = /[^a-z0-9ー\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Armenian}\p{Script=Georgian}\p{Lo}\p{Mn}\p{Mc}\p{Nd}]+/gu

/**
 * A name as part of an address: a–z, digits and hyphens. Empty if nothing of
 * it can be written that way. With `keepSigns`, scripts without a table of
 * Latin letters (Japanese, Korean, Thai, Hindi) stay as they are.
 */
export function addressPart(text, keepSigns = false) {
  return latinLetters(text)
    .toLowerCase()
    // As one character: `й` and `ϊ` can also be a letter and its mark.
    .normalize('NFC')
    .replace(/[\u0400-\u04ff]/g, char => CYRILLIC[char] ?? char)
    .replace(/[äöüßıłøæœđðþħŋəɛɔŧɓɗƙƴ]/g, char => LETTERS[char])
    .normalize('NFKD')
    // Accents, and the signs that only choose how an emoji is drawn.
    .replace(/[\u0300-\u036f\u20d0-\u20ff\ufe00-\ufe0f]/g, '')
    .replace(/[\u0400-\u04ff]/g, char => CYRILLIC[char] ?? '')
    .replace(/ου/g, 'ou')
    .replace(/[\u0370-\u03ff]/g, char => GREEK[char] ?? '')
    // `ǿ` is an `ø` only now that its accent is gone.
    .replace(/[ıłøæœđðþħŋəɛɔŧɓɗƙƴ]/g, char => LETTERS[char])
    .normalize('NFC')
    .replace(keepSigns ? BESIDE_SIGNS : /[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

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
  const listed = [...new Set(listOf(source, 'languages').map(code => code.toLowerCase()))].filter(isBlogLanguage)
  if (listed.length < 2) return { languages: [], main: undefined }

  const named = scalarOf(source, 'language')?.toLowerCase()
  const main = named && listed.includes(named) ? named : listed[0]
  return { languages: [main, ...listed.filter(code => code !== main)], main }
}

/**
 * The language of a blog with one, if its settings name it: `language: vi`,
 * or a list with one entry. Without it the site says so (`i18n.defaultLocale`).
 */
export function onlyLanguageOfSettings(text) {
  const source = String(text ?? '')
  const listed = [...new Set(listOf(source, 'languages').map(code => code.toLowerCase()))].filter(isBlogLanguage)
  if (listed.length) return listed.length === 1 ? listed[0] : undefined
  const named = scalarOf(source, 'language')?.toLowerCase()
  return named && isBlogLanguage(named) ? named : undefined
}

/** What the settings name as a language and the software does not know: it is left out. */
export function unknownLanguagesOfSettings(text) {
  const source = String(text ?? '')
  return [...listOf(source, 'languages'), scalarOf(source, 'language') ?? ''].filter(code => code && !isBlogLanguage(code.toLowerCase()))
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
  const match = /^\/([a-z]{2,3}(?:-[a-z]{2,4})?)(\/.*|$)/.exec(String(path ?? ''))
  if (!match || !languages.includes(match[1])) return { language: undefined, path }
  return { language: match[1], path: match[2] || '/' }
}

// Codes a browser may send for a language that has another one here.
const OTHER_CODES = { 'no': 'nb', 'iw': 'he', 'in': 'id', 'tl': 'fil', 'zh-tw': 'zh-hant', 'zh-hk': 'zh-hant', 'zh-mo': 'zh-hant' }

/**
 * Which language of the blog a reader's browser asks for: the first of the
 * browser's languages (`navigator.languages`) the blog is written in. The
 * country counts where the blog knows it (`pt-BR`); otherwise the language
 * does, in whichever form there is.
 *
 * @template {string} Code
 * @param {readonly string[] | undefined} wanted
 * @param {readonly Code[]} languages
 * @returns {Code | undefined}
 */
export function preferredLanguage(wanted, languages) {
  for (const tag of wanted ?? []) {
    const code = String(tag).toLowerCase()
    const base = code.split('-')[0]
    const known = [code, OTHER_CODES[code], code.split('-').slice(0, 2).join('-'), base, OTHER_CODES[base]].find(form => languages.includes(form)) ?? languages.find(form => form.split('-')[0] === base)
    if (known) return known
  }
  return undefined
}
