import { createResolver } from 'nuxt/kit'

const { resolve } = createResolver(import.meta.url)

// A look after the WordPress theme Graphene. Contains only values and
// utility classes.
export default defineNuxtConfig({
  css: [resolve('./app/assets/css/main.css')],

  // Every page names its fonts in its head. Without a limit that is every
  // weight and every script of the family, far more than a hundred entries a
  // page; used are regular and bold.
  fonts: {
    defaults: {
      weights: [400, 700],
      subsets: ['latin', 'latin-ext', 'cyrillic', 'greek']
    }
  }
})
