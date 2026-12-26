import { defineContentConfig } from '@nuxt/content'
import { defineBlogCollections } from 'nuxt-gitpress/collections'

export default defineContentConfig({
  collections: defineBlogCollections()
})
