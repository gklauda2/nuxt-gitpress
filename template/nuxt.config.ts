import { layers } from 'nuxt-gitpress'

// `npm run build` builds both parts of the blog: the public site, as plain
// files and without the editor, and the administration under `/admin/`, which
// is the only part with a server.
//
// Theme, core and editor come from the software. For a look of your own,
// copy `themes/twenty-twenty-four` from `node_modules/nuxt-gitpress` to `theme/`
// here and write `layers({ theme: './theme' })`.
export default defineNuxtConfig({
  extends: layers(),

  // Language of the blog: texts of the interface, dates and the `lang`
  // attribute of the pages. The one chosen in the administration under
  // Settings → Languages wins over it.
  i18n: {
    defaultLocale: 'en'
  },

  devServer: {
    port: 3200
  },

  // Static delivery: starting from the home page all linked pages are built;
  // the search is linked nowhere and is therefore listed here.
  nitro: {
    prerender: {
      crawlLinks: true,
      routes: ['/', '/search']
    }
  },

  compatibilityDate: '2026-01-01'
})
