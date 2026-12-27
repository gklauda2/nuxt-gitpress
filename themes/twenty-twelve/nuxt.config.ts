import { createResolver } from 'nuxt/kit'

const { resolve } = createResolver(import.meta.url)

// A look after the WordPress theme Twenty Twelve. Values and utility classes,
// and its own header: the name of the site above the menu, the header image
// below it.
export default defineNuxtConfig({
  css: [resolve('./app/assets/css/main.css')],

  // Every page names its fonts in its head. Without a limit that is every
  // weight and every script of the family; used are regular and bold.
  fonts: {
    defaults: {
      weights: [400, 700],
      subsets: ['latin', 'latin-ext', 'cyrillic', 'greek']
    }
  }
})
