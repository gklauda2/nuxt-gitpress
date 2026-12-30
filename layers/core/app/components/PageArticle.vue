<script setup lang="ts">
// A click on an image of the page opens it in full size.
provide(IMAGE_ZOOM, true)
const { blog } = useAppConfig()
import type { PagesCollectionItem } from '@nuxt/content'

// A static page in the layout of the blog. Shared by the public page and the
// preview of the editor, so that both always look the same.
defineProps<{
  page: Pick<PagesCollectionItem, 'title' | 'body'>
}>()
</script>

<template>
  <!-- Read by the search index, like the single view of a post. -->
  <article
    data-pagefind-body
    data-pagefind-meta="kind[data-kind]"
    data-kind="page"
    :class="blog.ui.article.root"
  >
    <h1 :class="blog.ui.article.title">
      {{ page.title }}
    </h1>
    <!-- An image the text flows around ends with the text. -->
    <div :class="['flow-root', blog.ui.article.body]">
      <ContentRenderer
        :value="page"
        :prose="false"
        :components="contentComponents"
      />
    </div>
  </article>
</template>
