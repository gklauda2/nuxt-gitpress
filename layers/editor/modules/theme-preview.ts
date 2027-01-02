import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { addTemplate, addTypeTemplate, defineNuxtModule } from 'nuxt/kit'

// A theme that is only being tried exists nowhere but in the browser of the
// user (pages/themes/preview.vue), so its stylesheet is made there, by Tailwind
// itself. For that the browser gets what Tailwind reads from the disk while a
// blog is built: its own rules and those of Nuxt UI. Loaded with the preview
// only.
const read = (file: string) => readFileSync(file, 'utf8')

export default defineNuxtModule({
  meta: { name: 'plainpress-theme-preview' },
  setup(_options, nuxt) {
    const need = createRequire(import.meta.url)
    const ui = dirname(need.resolve('@nuxt/ui/runtime/index.css'))

    addTemplate({
      filename: 'theme-css.mjs',
      async getContents(data) {
        // The colours of the blog, which Nuxt UI writes for every build.
        const colors = nuxt.options.build.templates.find(template => template.filename === 'ui.css')
        const stylesheets = {
          'tailwindcss': read(need.resolve('tailwindcss/index.css')),
          '@nuxt/ui': read(join(ui, 'index.css')),
          './keyframes.css': read(join(ui, 'keyframes.css')),
          '#build/ui.css': await colors?.getContents?.({ ...data, options: colors.options ?? {} }) ?? ''
        }
        const core = read(fileURLToPath(new URL('../../core/app/assets/css/base.css', import.meta.url)))
        return `export const stylesheets = ${JSON.stringify(stylesheets)}\nexport const coreStylesheet = ${JSON.stringify(core)}\n`
      }
    })
    addTypeTemplate({
      filename: 'types/theme-css.d.ts',
      getContents: () => 'declare module \'#build/theme-css.mjs\' {\n  export const stylesheets: Record<string, string>\n  export const coreStylesheet: string\n}\n'
    })
  }
})
