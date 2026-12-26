import { layers } from 'nuxt-gitpress'

// Two instances from the same blog: the public site is built statically and
// without the editor (`npm run build`). `npm run build:admin` builds the
// administration, a separate instance with a server that runs under a
// different address.
//
// Theme, core and editor come from the software. For a look of your own,
// copy `themes/default` from `node_modules/nuxt-gitpress` to `theme/`
// here and write `layers({ theme: './theme' })`.
export default defineNuxtConfig({
  extends: layers(),

  // Language of the blog: texts of the interface, dates and the `lang`
  // attribute of the pages. The editor follows the browser.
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
