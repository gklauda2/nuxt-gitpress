<script setup lang="ts">
const { blog } = useAppConfig()
import type { LoadPage, PostCardItem } from '../composables/usePosts'

const props = defineProps<{
  // The posts of this page only; `total` counts the whole list.
  posts: PostCardItem[]
  page: number
  perPage: number
  total: number
  // Address of a list page; the pagination consists of real links so that
  // every page is built statically.
  pageTo: (page: number) => string
  // Loads the posts of a further page, for a list that grows (`pagination` in
  // the settings).
  load: LoadPage
}>()

const router = useRouter()
const settings = await useBlogSettings()
const grows = settings.value.pagination === 'more'
const count = computed(() => pageCount(props.total, props.perPage))
const { added, reached, loading, more, isHere } = await useGrowingList({
  first: props.page,
  count: grows ? count.value : 0,
  load: page => props.load(page)
})

// A new post moves the others down: the next page may then begin with one
// that is here already.
const shown = computed(() => {
  const known = new Set<number>()
  return [...props.posts, ...added.value].filter(({ postId }) => !known.has(postId) && known.add(postId))
})

// The keyboard goes on with the first post that was added, and a screen reader
// says its title. After a click with the mouse the page stays where it is.
async function onMore(event: MouseEvent) {
  const before = shown.value.length
  const next = router.resolve({ path: props.pageTo(reached.value + 1) }).href
  try {
    await more()
  }
  catch {
    // Offline, or the site was built anew since: there the page itself helps.
    if (isHere()) window.location.assign(next)
    return
  }
  await nextTick()
  if (!isHere()) return
  const links = tiles.value?.children[before]?.querySelectorAll<HTMLElement>('a[href]:not([tabindex="-1"])')
  links?.[0]?.focus({ preventScroll: event.detail > 0 })
}

const tiles = useTemplateRef<HTMLElement>('tiles')
if (blog.postTiles) useTiles(tiles)
</script>

<template>
  <div>
    <div
      v-if="shown.length"
      ref="tiles"
      :data-tiles="blog.postTiles ? '' : undefined"
      :class="blog.ui.list.posts"
    >
      <PostCard
        v-for="(post, index) in shown"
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

    <ListPages
      v-if="count > 1"
      :page="reached"
      :first-page="page"
      :count="count"
      :page-to="pageTo"
      :grows="grows"
      :loading="loading"
      @more="onMore"
    />
  </div>
</template>
