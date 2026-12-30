import * as tailwind from 'tailwindcss'
import { coreStylesheet, stylesheets } from '#build/theme-css.mjs'
import type { Theme, ThemeProblem } from '../../../../theme-format.mjs'
import { classesOfTheme, themeStylesheet, unknownClasses } from '../../../../theme-format.mjs'

// Tailwind in the browser, for a theme that no build has seen yet. Imported
// only where it is needed (`import()`): it is large.

const options = {
  base: '/',
  async loadStylesheet(id: string) {
    const content = stylesheets[id]
    if (content === undefined) throw new Error(`Unknown stylesheet ${id}`)
    return { path: `/${id}`, base: '/', content }
  }
}

/** What only Tailwind can tell: whether the stylesheet can be read, and which classes do not exist. */
export async function findUnknownClasses(theme: Theme): Promise<ThemeProblem[]> {
  const stylesheet = themeStylesheet(theme)
  try {
    await tailwind.compile(stylesheet, options)
  } catch (error) {
    return [{ kind: 'value', stop: true, text: `The stylesheet made of this theme cannot be read: ${error instanceof Error ? error.message : String(error)}` }]
  }
  // Not promised to stay: without it nothing is said about the classes.
  const system = await tailwind.__unstable__loadDesignSystem?.(stylesheet, options)
  return system ? unknownClasses(theme, names => system.candidatesToCss(names)) : []
}

/** Turns names of classes into the stylesheet of the blog in this theme. Names add up from call to call. */
export async function compileTheme(theme: Theme): Promise<(names: Iterable<string>) => string> {
  const compiled = await tailwind.compile(`${themeStylesheet(theme)}\n${coreStylesheet}`, options)
  compiled.build([...classesOfTheme(theme).keys()])
  return names => compiled.build([...names])
}
