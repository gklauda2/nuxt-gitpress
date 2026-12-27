import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'
import { themeFolders } from '../../../index.mjs'
import { THEME_PREVIEW, themeLabel } from '../../../theme-choice.mjs'
import type { ThemeChoice } from '../shared/utils/themeChoice'

// The themes the settings offer: those of the software and those in the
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
    const target = join(nuxt.options.buildDir, 'theme-previews')
    rmSync(target, { recursive: true, force: true })
    mkdirSync(target, { recursive: true })

    const choice: ThemeChoice[] = []
    const add = (name: string, folder: string) => {
      const file = previewOf(folder)
      let preview = ''
      if (file) {
        const served = `${name || 'own'}${extname(file)}`
        copyFileSync(join(folder, file), join(target, served))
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
    nuxt.options.nitro.publicAssets ??= []
    nuxt.options.nitro.publicAssets.push({ dir: target, baseURL: BASE, maxAge: 60 * 60 })
  }
})
