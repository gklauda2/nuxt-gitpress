// Which theme a blog is built with. The package ships several looks, and a
// blog may keep more of its own in the folder `themes/`, one folder each;
// `theme:` in `content/settings.yml` names the one in use. Kept free of
// anything but text, so that the build, the editor and the tests share it.

/** Folder of a blog that holds its own themes, one folder each. */
export const THEMES_DIR = 'themes'

/** The theme of a blog that names none. */
export const DEFAULT_THEME = 'twenty-twenty-four'

/** What a theme may be called: the name of its folder. */
export const THEME_NAME = /^[a-z0-9][a-z0-9-]*$/

/** The picture of a theme for the choice in the settings, in its folder. */
export const THEME_PREVIEW = /^screenshot\.(avif|webp|png|jpe?g)$/

/** The names that can be themes, sorted. */
export function themeNames(folders) {
  return [...new Set(folders.filter(name => THEME_NAME.test(name)))].sort()
}

/**
 * The value of `theme:` in the text of `settings.yml`, without reading the
 * rest of the file: the build needs it before anything can parse YAML.
 */
export function themeOfSettings(text) {
  const match = /^theme:[ \t]*(?:"([^"\n]*)"|'([^'\n]*)'|([^\s#]+))[ \t]*(?:#.*)?$/m.exec(String(text ?? ''))
  const name = (match?.[1] ?? match?.[2] ?? match?.[3] ?? '').trim()
  return THEME_NAME.test(name) ? name : undefined
}

/** The title in the text of a `theme.json`, otherwise one made of its name. */
export function themeTitle(text, name) {
  try {
    const { title } = JSON.parse(text)
    if (typeof title === 'string' && title.trim()) return title.trim().slice(0, 60)
  }
  catch {
    // Not readable: the name of the folder will do.
  }
  return themeLabel(name)
}

/** How a theme is called in the choice: `twenty-twelve` becomes "Twenty Twelve". */
export function themeLabel(name) {
  return String(name).split('-').filter(Boolean).map(word => word[0].toUpperCase() + word.slice(1)).join(' ')
}
