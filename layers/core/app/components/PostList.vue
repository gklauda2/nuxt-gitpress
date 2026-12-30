<script setup lang="ts">
const { blog } = useAppConfig()
import type { PostCardItem } from '../composables/usePosts'

// Handed over as a route, not as text: the buttons would rewrite a text
// into the language of the page and drop its closing slash.
const pageLink = (page: number) => ({ path: props.pageTo(page) })

// Narrow enough for a small screen: one neighbour on each side, and no
// buttons for the first and the last page, which stand there as numbers
// anyway. Should it still not fit, the row breaks instead of leaving the page.
const paginationUi = { list: 'flex-wrap justify-center', first: 'hidden', last: 'hidden' }

const props = defineProps<{
  // The posts of this page only; `total` counts the whole list.
  posts: PostCardItem[]
  page: number
  perPage: number
  total: number
  // Address of a list page; the pagination consists of real links so that
  // every page is built statically.
  pageTo: (page: number) => string
}>()

const tiles = useTemplateRef<HTMLElement>('tiles')
if (blog.postTiles) useTiles(tiles)
</script>

<template>
  <div>
    <div
      v-if="posts.length"
      ref="tiles"
      :data-tiles="blog.postTiles ? '' : undefined"
      :class="blog.ui.list.posts"
    >
      <PostCard
        v-for="(post, index) in posts"
        :key="post.postId"
        :post="post"
        :lead="index === 0"
      />
    </div>

    <p
      v-else
      :class="blog.ui.list.empty"
    >
      {{ $t('list.empty') }}
    </p>

    <UPagination
      v-if="total > perPage"
      :page="page"
      :total="total"
      :items-per-page="perPage"
      :to="pageLink"
      size="xs"
      color="neutral"
      variant="outline"
      active-color="neutral"
      active-variant="solid"
      show-edges
      :sibling-count="1"
      :ui="paginationUi"
      :class="blog.ui.list.pagination"
    />
  </div>
</template>
