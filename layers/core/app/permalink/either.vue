<script setup lang="ts">
import { languageFolder } from '../../../../languages.mjs'

// With the pattern `/%postname%/` a post and a static page have addresses of
// the same form. This route serves both: a page wins where both carry the
// name, as it does in WordPress.
const route = useRoute()
const slug = String(route.params.slug)

const language = useContentLanguage().value

const { data: isPage } = await useAsyncData(`is-page-${language}-${slug}`, async () =>
  !!(await queryCollection('pages').path(`/${languageFolder(language, 'pages')}/${slug}`).where('draft', '=', false).select('title').first())
)
</script>

<template>
  <PageEntry
    v-if="isPage"
    :slug="slug"
  />
  <PostEntry
    v-else
    :parts="{ postname: slug }"
  />
</template>
