import { defineContentConfig } from '@nuxt/content'
import { defineBlogCollections } from 'plainpress/collections'

export default defineContentConfig({
  collections: defineBlogCollections()
})
