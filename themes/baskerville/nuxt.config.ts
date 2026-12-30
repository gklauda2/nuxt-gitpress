import { createResolver } from 'nuxt/kit'

const { resolve } = createResolver(import.meta.url)

// A look after the WordPress theme Baskerville 2. Contains only values and
// utility classes.
export default defineNuxtConfig({
  css: [resolve('./app/assets/css/main.css')],
  // Every page names its fonts in its head: only the weights and the sets of
  // letters the look uses. The headings have Cyrillic, Greek and Vietnamese too.
  fonts: { defaults: { weights: [400, 700], subsets: ['latin', 'latin-ext', 'cyrillic', 'greek', 'vietnamese'] } }
})
