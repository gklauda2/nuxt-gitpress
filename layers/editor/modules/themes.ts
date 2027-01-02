import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'
import { themeFolders } from '../../../index.mjs'
import { isDataTheme } from '../../../theme-build.mjs'
import { DEFAULT_THEME, THEME_PREVIEW, THEMES_DIR, themeLabel, themeTitle } from '../../../theme-choice.mjs'
import { THEME_FILE } from '../../../theme-format.mjs'
import type { ThemeChoice } from '../shared/utils/themeChoice'

// The themes the administration offers (pages/themes.vue): those of the software and those in the
// folder of the blog for its own ones, each with its picture (`screenshot.*` in the
// folder of the theme). Found while the administration is built, since it is
// built from the repository of the blog; a new theme there shows after the
// next build. The pictures are copied to one folder that is served, so that
// nothing else of a theme is published.
const BASE = '/_themes'

function previewOf(folder: string): string | undefined {
  if (!existsSync(folder)) return undefined
  return readdirSync(folder).find(name => THEME_PREVIEW.test(name))
}

function labelOf(name: string, folder: string): string {
  if (!name) return ''
  return isDataTheme(folder) ? themeTitle(readFileSync(join(folder, THEME_FILE), 'utf8'), name) : themeLabel(name)
}

export default defineNuxtModule({
  meta: { name: 'plainpress-themes' },
  setup(_options, nuxt) {
    const site = nuxt.options.rootDir
    const choice: ThemeChoice[] = []
    // The pictures: where each lies, and the name it is served under.
    const pictures: Array<{ from: string, served: string }> = []
    const add = (name: string, folder: string) => {
      const file = previewOf(folder)
      let preview = ''
      if (file) {
        const served = `${name || 'own'}${extname(file)}`
        pictures.push({ from: join(folder, file), served })
        preview = `${BASE}/${served}`
      }
      choice.push({ name, label: labelOf(name, folder), preview })
    }

    // The theme the configuration of the blog names, without a name: it is
    // in use as long as the settings name no other.
    const own = process.env.PLAINPRESS_OWN_THEME
    if (own) add('', resolve(site, own))
    // The folder `layers({ themes })` names.
    const folderOfBlog = process.env.PLAINPRESS_THEMES || THEMES_DIR
    for (const [name, folder] of themeFolders(site, folderOfBlog)) add(name, folder)

    nuxt.options.runtimeConfig.public.themes = choice
    nuxt.options.runtimeConfig.public.themesFolder = relative(site, resolve(site, folderOfBlog)).replaceAll('\\', '/')
    nuxt.options.runtimeConfig.public.defaultTheme = DEFAULT_THEME

    const copyTo = (target: string) => {
      rmSync(target, { recursive: true, force: true })
      mkdirSync(target, { recursive: true })
      for (const picture of pictures) copyFileSync(picture.from, join(target, picture.served))
    }

    // While developing, a folder of their own is served.
    if (nuxt.options.dev) {
      const target = join(nuxt.options.buildDir, 'theme-previews')
      copyTo(target)
      nuxt.options.nitro.publicAssets ??= []
      nuxt.options.nitro.publicAssets.push({ dir: target, baseURL: BASE, maxAge: 60 * 60 })
      return
    }
    // A build empties its build folder after the modules were set up, so
    // nothing put there now would survive: the pictures are written straight
    // to the public files of the build, when those are put together.
    nuxt.hook('nitro:build:public-assets', (nitro) => {
      copyTo(join(nitro.options.output.publicDir, BASE))
    })
  }
})
