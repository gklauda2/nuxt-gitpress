import type { Document } from 'yaml'
import { isMap, parseDocument } from 'yaml'
import { isBlogLanguage } from '../../../../languages.mjs'

// Translates between `settings.yml` and the settings form.

export const SETTINGS_FILE = 'settings.yml'

export interface MenuEntry {
  label: string
  to: string
}

export interface ChannelEntry {
  label: string
  // Iconify name: `i-simple-icons-mastodon`
  icon: string
  to: string
}

/** What a blog in several languages says differently in a language that is not its main one. */
export interface SettingsTranslation {
  title: string
  tagline: string
  footer: string
  // The labels of the menu, one per entry of the menu and in its order;
  // an empty one keeps the label of the main language.
  menu: string[]
  // Where each entry leads in this language, in the same order: a page can
  // have a name of its own in the address of a language (`/about-us/`). An
  // empty one leads where the main language does. The form does not show
  // them; they are kept so that saving does not lose them.
  menuTo: string[]
}

/** The settings as the form edits them. Optional texts are empty instead of missing. */
export interface SettingsDraft {
  title: string
  url: string
  tagline: string
  // Name of the theme the blog is built with; empty for the blog's own.
  theme: string
  headerImage: string
  icon: string
  // Picture a shared link to the blog is shown with; empty for the header image or the icon.
  shareImage: string
  postsPerPage: number
  // What stands below a list: the numbers of its pages, or a button that adds the next one.
  pagination: 'numbers' | 'more'
  // Width of the picture of a post on the post itself; nothing leaves it to the theme, 0 hides it.
  postImageWidth?: number
  footer: string
  menu: MenuEntry[]
  channels: ChannelEntry[]
  // Whether an icon for the feed of the blog stands behind the channels.
  feedIcon: boolean
  // The languages the blog is written in, the main one first. A blog with
  // one language has it here if its settings name it, and none otherwise.
  languages: string[]
  // By language: every one but the main one, and those that were taken out
  // of the blog and whose texts are still in the file.
  translations: Record<string, SettingsTranslation>
}

// Default of the schema for `postsPerPage`.
const DEFAULT_POSTS_PER_PAGE = 10

// Scheme and host, nothing behind them: the paths come from the pages.
export const SITE_URL_PATTERN = /^https?:\/\/[^/\s?#]+\/*$/i

export const ICON_NAME_PATTERN = /^i-[a-z0-9]+(?:-[a-z0-9]+)+$/

function asRows(value: unknown): Array<Record<string, unknown>> {
  if (!Array.isArray(value)) return []
  return value.filter((row): row is Record<string, unknown> => typeof row === 'object' && row !== null)
}

/** A code as the software writes it: the file may say `DE`. */
const languageCode = (value: unknown) => asText(value).trim().toLowerCase()

/** The texts of the other languages as they are in the file, by language. */
function storedTranslations(data: Record<string, unknown>): Record<string, unknown> {
  const stored = typeof data.translations === 'object' && data.translations !== null ? data.translations : {}
  return Object.fromEntries(Object.entries(stored).map(([code, texts]) => [languageCode(code), texts as unknown]))
}

/** The languages of the blog as the file names them, the main one first; nothing if it names none. */
function languagesFromData(data: Record<string, unknown>): string[] {
  const named = [...new Set(asList(data.languages).map(languageCode).filter(isBlogLanguage))]
  const main = languageCode(data.language)
  if (!named.length) return isBlogLanguage(main) ? [main] : []
  return named.includes(main) ? [main, ...named.filter(code => code !== main)] : named
}

function translationFromData(value: unknown, menu: MenuEntry[]): SettingsTranslation {
  const data = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>
  const translated = asRows(data.menu).map(row => ({ label: asText(row.label), to: asText(row.to) }))
  // An entry is found by its target, since the order of the file may differ.
  // A page can have another address in the language: in a menu of the same
  // length such an entry is the one at the same place, unless that row
  // belongs to another entry by its target.
  const sameLength = translated.length === menu.length
  const rowFor = (entry: MenuEntry, at: number) => {
    const byTarget = translated.find(row => row.to === entry.to)
    if (byTarget) return byTarget
    const here = sameLength ? translated[at] : undefined
    return here && !menu.some(other => other.to === here.to) ? here : undefined
  }
  return {
    title: asText(data.title),
    tagline: asText(data.tagline),
    footer: asText(data.footer),
    menu: menu.map((entry, at) => {
      const label = rowFor(entry, at)?.label ?? ''
      return label === entry.label ? '' : label
    }),
    menuTo: menu.map((entry, at) => {
      const to = rowFor(entry, at)?.to ?? ''
      return to === entry.to ? '' : to
    })
  }
}

/** A translation with nothing in it, for a language that was just added. */
export function emptySettingsTranslation(menu: MenuEntry[]): SettingsTranslation {
  return { title: '', tagline: '', footer: '', menu: menu.map(() => ''), menuTo: menu.map(() => '') }
}

/**
 * Makes another language of the blog the main one. Its title, tagline,
 * footer and menu take the place of those of the main language so far, which
 * become a translation. Wherever a language had no text of its own and showed
 * that of the main language, it goes on showing the same one.
 *
 * A blog with one language takes the other instead of the one it had.
 */
export function makeMainLanguage(draft: SettingsDraft, code: string) {
  const own = draft.translations[code] ?? emptySettingsTranslation(draft.menu)
  const others = draft.languages.filter(other => other !== code)
  // The texts of the main language are the settings themselves. An entry
  // left from the time it was a translation would now hide them.
  const main = draft.languages[0]
  if (main && main !== code) draft.translations[main] = emptySettingsTranslation(draft.menu)
  const rest = others.map(other => (draft.translations[other] ??= emptySettingsTranslation(draft.menu)))

  for (const field of ['title', 'tagline', 'footer'] as const) {
    const before = draft[field]
    if (!own[field] || own[field] === before) continue
    draft[field] = own[field]
    for (const texts of rest) texts[field] ||= before
  }
  // The rows stay the same objects: the form keeps the labels of the other
  // languages with them.
  draft.menu.forEach((entry, at) => {
    const { label, to } = entry
    entry.label = own.menu[at] || label
    entry.to = own.menuTo[at] || to
    for (const texts of rest) {
      if (entry.label !== label) texts.menu[at] ||= label
      if (entry.to !== to) texts.menuTo[at] ||= to
    }
  })
  // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
  delete draft.translations[code]
  draft.languages = draft.languages.length > 1 ? [code, ...others] : [code]
}

/** Builds the form state from parsed settings, with the defaults of the schema. */
export function settingsDraftFromData(data: Record<string, unknown>): SettingsDraft {
  const menu = asRows(data.menu).map(row => ({ label: asText(row.label), to: asText(row.to) }))
  const languages = languagesFromData(data)
  const stored = storedTranslations(data)
  return {
    languages,
    translations: Object.fromEntries([...new Set([...languages.slice(1), ...Object.keys(stored).filter(isBlogLanguage)])].map(code => [code, translationFromData(stored[code], menu)])),
    title: asText(data.title),
    url: asText(data.url),
    tagline: asText(data.tagline),
    theme: asText(data.theme),
    headerImage: asText(data.headerImage),
    icon: asText(data.icon),
    shareImage: asText(data.shareImage),
    postsPerPage: Number(data.postsPerPage) || DEFAULT_POSTS_PER_PAGE,
    pagination: data.pagination === 'more' ? 'more' : 'numbers',
    ...(/^\d+$/.test(String(data.postImageWidth)) ? { postImageWidth: Number(data.postImageWidth) } : {}),
    footer: asText(data.footer),
    menu,
    channels: asRows(data.channels).map(row => ({ label: asText(row.label), icon: asText(row.icon), to: asText(row.to) })),
    feedIcon: data.feedIcon !== false
  }
}

export function settingsDraftFromYaml(raw: string): SettingsDraft {
  const parsed: unknown = parseDocument(raw).toJS()
  return settingsDraftFromData(typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {})
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/**
 * Writes the settings. `existingRaw` is the previous version of the file:
 * keys the form does not know stay, and so do comments and the layout of
 * everything that has not changed.
 */
export function serializeSettings(draft: SettingsDraft, existingRaw = ''): string {
  const doc: Document = parseDocument(existingRaw)
  // An empty or unusable file: start with an empty list of keys.
  if (!isMap(doc.contents)) doc.contents = doc.createNode({})
  const current = (doc.toJS() ?? {}) as Record<string, unknown>

  const set = (key: string, value: unknown) => {
    if (!same(current[key], value)) doc.set(key, value)
  }
  // Optional texts that are empty are not in the file at all.
  const setOptional = (key: string, value: string) => {
    if (value) set(key, value)
    else doc.delete(key)
  }

  set('title', draft.title)
  setOptional('url', draft.url.trim().replace(/\/+$/, ''))
  setOptional('tagline', draft.tagline)
  setOptional('theme', draft.theme)
  setOptional('headerImage', draft.headerImage)
  setOptional('icon', draft.icon)
  setOptional('shareImage', draft.shareImage)
  set('postsPerPage', draft.postsPerPage)
  setOptional('pagination', draft.pagination === 'more' ? 'more' : '')
  if (typeof draft.postImageWidth === 'number') set('postImageWidth', draft.postImageWidth)
  else doc.delete('postImageWidth')
  // Rows are compared without foreign keys of a row: only a real change
  // rewrites the list.
  if (!same(settingsDraftFromData(current).menu, draft.menu)) doc.set('menu', draft.menu)
  if (!same(settingsDraftFromData(current).channels, draft.channels)) doc.set('channels', draft.channels)
  // Shown unless the file says otherwise.
  if (settingsDraftFromData(current).feedIcon !== draft.feedIcon) {
    if (draft.feedIcon) doc.delete('feedIcon')
    else doc.set('feedIcon', false)
  }
  setOptional('footer', draft.footer)

  // The list names the main language first, so `language` is only needed
  // for a blog with one.
  const { languages } = draft
  const several = languages.length > 1
  if (!same(languagesFromData(current), languages) || (several && current.language !== undefined)) {
    if (several) doc.set('languages', doc.createNode(languages, { flow: true }))
    else doc.delete('languages')
    if (languages.length === 1) doc.set('language', languages[0])
    else doc.delete('language')
  }
  // The texts of a language: only what is filled in, for the languages of
  // the blog and for one that was just taken out. Those taken out earlier
  // stay as they are in the file, in case they come back.
  const had = languagesFromData(current)
  const inFile = storedTranslations(current)
  const takenOut = Object.keys(draft.translations).filter(code => !languages.includes(code) && (had.includes(code) || !(code in inFile)))
  if (several || takenOut.length) {
    const before = inFile
    const translations: Record<string, unknown> = { ...before }
    // The texts of the main language are the settings themselves.
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    if (had[0] !== languages[0] && !draft.translations[languages[0]!]) delete translations[languages[0]!]
    for (const code of [...languages.slice(1), ...takenOut]) {
      const texts = draft.translations[code] ?? emptySettingsTranslation(draft.menu)
      const entry: Record<string, unknown> = {}
      if (texts.title) entry.title = texts.title
      if (texts.tagline) entry.tagline = texts.tagline
      if (texts.footer) entry.footer = texts.footer
      const targets = texts.menuTo ?? []
      if (texts.menu.some(Boolean) || targets.some(Boolean)) {
        entry.menu = draft.menu.map((item, at) => ({ label: texts.menu[at] || item.label, to: targets[at] || item.to }))
      }
      if (Object.keys(entry).length) translations[code] = entry
      else delete translations[code]
    }
    if (!same(before, translations)) {
      if (Object.keys(translations).length) doc.set('translations', translations)
      else doc.delete('translations')
    }
  }

  return doc.toString({ lineWidth: 0, flowCollectionPadding: false })
}

export interface SettingsProblem {
  // Path of the field in the form: `title`, `menu.0.label`
  field: string
  kind: 'required' | 'postsPerPage' | 'icon' | 'url'
}

/**
 * The rules of the `settings` collection: the title and every field of a menu
 * entry or channel are required texts, the posts per page a number. On top of
 * the schema the number must be a whole one from 1, an icon must look like
 * an Iconify name and the address of the site like `https://example.org`; anything else would build but break the site.
 */
export function settingsProblems(draft: SettingsDraft): SettingsProblem[] {
  const problems: SettingsProblem[] = []
  const required = (field: string, value: string) => {
    if (!value.trim()) problems.push({ field, kind: 'required' })
  }

  required('title', draft.title)
  if (draft.url.trim() && !SITE_URL_PATTERN.test(draft.url.trim())) problems.push({ field: 'url', kind: 'url' })
  if (!Number.isInteger(draft.postsPerPage) || draft.postsPerPage < 1) problems.push({ field: 'postsPerPage', kind: 'postsPerPage' })
  draft.menu.forEach((entry, index) => {
    required(`menu.${index}.label`, entry.label)
    required(`menu.${index}.to`, entry.to)
  })
  draft.channels.forEach((entry, index) => {
    required(`channels.${index}.label`, entry.label)
    if (!entry.icon.trim()) problems.push({ field: `channels.${index}.icon`, kind: 'required' })
    else if (!ICON_NAME_PATTERN.test(entry.icon)) problems.push({ field: `channels.${index}.icon`, kind: 'icon' })
    required(`channels.${index}.to`, entry.to)
  })
  return problems
}
