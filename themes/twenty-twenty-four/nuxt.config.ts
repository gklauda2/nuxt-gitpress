import { createResolver } from 'nuxt/kit'

const { resolve } = createResolver(import.meta.url)

// A look after the WordPress theme Twenty Twenty-Four. Values and utility
// classes, and its own header: the name of the site on the left of one bar,
// the menu on its right.
export default defineNuxtConfig({
  css: [resolve('./app/assets/css/main.css')],

  // Every page names its fonts in its head. Without a limit that is every
  // weight and every script of both families; used are regular, medium and
  // semibold. A browser fetches the Greek letters only where there are some.
  fonts: {
    defaults: {
      weights: [400, 500, 600],
      subsets: ['latin', 'latin-ext', 'greek']
    }
  }
})
