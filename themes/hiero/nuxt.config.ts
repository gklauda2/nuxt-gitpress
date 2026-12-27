import { createResolver } from 'nuxt/kit'

const { resolve } = createResolver(import.meta.url)

// A look after the WordPress theme Hiero. Contains only values and utility
// classes.
export default defineNuxtConfig({
  css: [resolve('./app/assets/css/main.css')],
  fonts: { defaults: { weights: [400, 700], subsets: ['latin', 'latin-ext'] } }
})
