// The layers of the software, for the `extends` of a site:
//
//   import { layers } from 'plainpress'
//   export default defineNuxtConfig({ extends: layers() })
//
// Nuxt takes a layer from a folder; it does not find one behind the name of
// a package. So the folders are resolved here, wherever the package lies.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_THEME, THEMES_DIR, themeNames, themeOfSettings } from './theme-choice.mjs'
import { buildTheme, isDataTheme } from './theme-build.mjs'

const root = dirname(fileURLToPath(import.meta.url))

/** Blog logic and neutral components. */
export const core = join(root, 'layers', 'core')
/** The administration under /admin. */
export const editor = join(root, 'layers', 'editor')
/** The look of a blog that names none, and the template for your own. */
export const defaultTheme = join(root, 'themes', DEFAULT_THEME)

/** The folder with the looks the software ships, one folder each. */
export const bundledThemes = join(root, 'themes')

function foldersOf(dir) {
  if (!existsSync(dir)) return []
  return themeNames(readdirSync(dir, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name))
}

/**
 * The themes a blog can be built with, by name: those of the package and
 * those in the folder `themes` of the blog. One of the blog wins over one of
 * the package with the same name.
 */
export function themeFolders(site = process.cwd(), themes = THEMES_DIR) {
  const found = new Map()
  for (const name of foldersOf(bundledThemes)) found.set(name, join(bundledThemes, name))
  const own = resolve(site, themes)
  for (const name of foldersOf(own)) found.set(name, join(own, name))
  return found
}

/** The theme the environment asks for, also by the name of the variable from before the software was renamed. */
const themeOfEnvironment = (env = process.env) => env.PLAINPRESS_THEME || env.GITPRESS_THEME || ''

/**
 * The theme a blog is built with: the one `theme:` in its
 * `content/settings.yml` names (PLAINPRESS_THEME in the environment wins over
 * that, to try a look without a commit). Without an entry, or if it names a
 * theme that is missing, `fallback`: the theme the configuration of the blog
 * names, otherwise the default one. A theme that is only data (`theme.json`)
 * is turned into a layer first.
 */
export function themeOf({ site = process.cwd(), themes = THEMES_DIR, fallback = defaultTheme } = {}) {
  const settings = join(site, 'content', 'settings.yml')
  const wanted = themeOfEnvironment() || (existsSync(settings) ? themeOfSettings(readFileSync(settings, 'utf8')) : undefined)
  if (!wanted) return fallback
  const folder = themeFolders(site, themes).get(wanted)
  if (!folder) console.warn(`[plainpress] The theme "${wanted}" is neither in the package nor in ${themes}; building with the usual one.`)
  if (!folder) return fallback
  return isDataTheme(folder) ? buildTheme(folder, { site, software: root }) ?? fallback : folder
}

/**
 * The layers of a site, in the order Nuxt needs: the theme first, so that its
 * components override those of the editor and the core.
 *
 * - `theme`: folder of the blog's own theme, used as long as its settings
 *   name no other; without it the default one.
 * - `themes`: folder of the blog with further themes, one folder each
 *   (`themes` if not given).
 * - `admin`: with the editor. Without it the environment decides
 *   (BLOG_ADMIN=1, which `plainpress dev|build --admin` sets).
 */
export function layers({ theme, themes = THEMES_DIR, admin = process.env.BLOG_ADMIN === '1' } = {}) {
  // The editor offers the blog's own theme in its choice (modules/themes.ts).
  if (theme) process.env.PLAINPRESS_OWN_THEME = theme
  else delete process.env.PLAINPRESS_OWN_THEME
  // And it saves new themes where the build looks for them.
  process.env.PLAINPRESS_THEMES = themes
  return [themeOf({ themes, fallback: theme ?? defaultTheme }), ...(admin ? [editor] : []), core]
}
