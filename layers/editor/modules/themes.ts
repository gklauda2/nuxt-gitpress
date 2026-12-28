import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'
import { themeFolders } from '../../../index.mjs'
import { DEFAULT_THEME, THEME_PREVIEW, themeLabel } from '../../../theme-choice.mjs'
import type { ThemeChoice } from '../shared/utils/themeChoice'

// The themes the administration offers (pages/themes.vue): those of the software and those in the
// folder `themes` of the blog, each with its picture (`screenshot.*` in the
// folder of the theme). Found while the administration is built, since it is
// built from the repository of the blog; a new theme there shows after the
// next build. The pictures are copied to one folder that is served, so that
// nothing else of a theme is published.
const BASE = '/_themes'

function previewOf(folder: string): string | undefined {
  if (!existsSync(folder)) return undefined
  return readdirSync(folder).find(name => THEME_PREVIEW.test(name))
}

export default defineNuxtModule({
  meta: { name: 'gitpress-themes' },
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
      choice.push({ name, label: name ? themeLabel(name) : '', preview })
    }

    // The theme the configuration of the blog names, without a name: it is
    // in use as long as the settings name no other.
    const own = process.env.GITPRESS_OWN_THEME
    if (own) add('', resolve(site, own))
    for (const [name, folder] of themeFolders(site)) add(name, folder)

    nuxt.options.runtimeConfig.public.themes = choice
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
