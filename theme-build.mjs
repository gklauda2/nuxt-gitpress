// Turns a theme that is data (`themes/<name>/theme.json`, see
// `theme-format.mjs`) into a theme Nuxt can build with: a layer with its
// stylesheet and its `app.config.ts`. It is written anew for every build, into
// a folder no repository holds, so that a better translation in a new version
// of the software reaches every theme of this kind.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import { checkTheme, classesOfTheme, FONT_SUBSETS, readAnswer, THEME_FILE, themeConfig, themeStylesheet } from './theme-format.mjs'

/** Whether a folder holds a theme that is data. One with a `nuxt.config.ts` is a layer already. */
export function isDataTheme(folder) {
  return existsSync(join(folder, THEME_FILE)) && !existsSync(join(folder, 'nuxt.config.ts'))
}

/** Writes only what differs: a development server watches these files. */
function write(file, text) {
  if (existsSync(file) && readFileSync(file, 'utf8') === text) return
  writeFileSync(file, text)
}

/**
 * The layer made of the theme in `folder`, or nothing if its file cannot be
 * used: a blog is rather built with its usual look than not at all.
 */
export function buildTheme(folder, { site, software }) {
  let checked
  try {
    checked = checkTheme(readAnswer(readFileSync(join(folder, THEME_FILE), 'utf8')))
  }
  catch (error) {
    checked = { problems: [{ stop: true, text: String(error) }] }
  }
  const { theme, problems } = checked
  if (!theme) {
    for (const problem of problems.filter(({ stop }) => stop)) console.warn(`[plainpress] ${join(folder, THEME_FILE)}: ${problem.text}`)
    return undefined
  }

  const target = join(site, '.data', 'themes', basename(folder))
  const styles = join(target, 'app', 'assets', 'css')
  mkdirSync(styles, { recursive: true })
  const slashes = path => path.replaceAll('\\', '/')
  // The folder lies outside of the repository, where Tailwind does not look by
  // itself: the classes of the theme are handed over by name.
  write(join(styles, 'main.css'), themeStylesheet(theme, [
    `@source "${slashes(relative(styles, join(software, 'layers')))}";`,
    // Each on a line of its own, so that none can spoil the others.
    ...[...classesOfTheme(theme).keys(), ...classesOfTheme({ ui: { viewer: themeConfig(theme).ui.viewer } }).keys()].map(name => `@source inline("${name}");`)
  ]))
  const { menuMode, menuSide, postOrientation, ...rest } = themeConfig(theme)
  write(join(target, 'app', 'app.config.ts'), `// Written by the build from ${THEME_FILE}; changes here are lost.
export default defineAppConfig({
  blog: {
    menuMode: ${JSON.stringify(menuMode)} as const,
    menuSide: ${JSON.stringify(menuSide)} as const,
    postOrientation: ${JSON.stringify(postOrientation)} as const,
    ...${JSON.stringify(rest, null, 2)}
  }
})
`)
  write(join(target, 'nuxt.config.ts'), `// Written by the build from ${THEME_FILE}; changes here are lost.
import { fileURLToPath } from 'node:url'

export default defineNuxtConfig({
  css: [fileURLToPath(new URL('./app/assets/css/main.css', import.meta.url))],
  fonts: { defaults: { weights: ${JSON.stringify(theme.fonts.weights)}, subsets: ${JSON.stringify(FONT_SUBSETS)} } }
})
`)
  return target
}
