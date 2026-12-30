<script setup lang="ts">
import type { PagesCollectionItem, PostsCollectionItem } from '@nuxt/content'
import { languageFolder } from '../../../../languages.mjs'
import type { PostCardItem } from '../../../core/app/composables/usePosts'

// A page of the blog as its readers see it, for the preview of a theme: the
// newest post, or a static page.
const props = defineProps<{
  view: 'post' | 'page'
}>()
const emit = defineEmits<{
  // Its address in the blog, for the menu.
  found: [address: string]
}>()

const { t } = useI18n()
const language = useContentLanguage().value
const inSite = useSitePath()
// The newest one and the one before it, to which it links.
const recent = await useRecentPosts(2)

const { data } = await useAsyncData(`theme-sample-${props.view}`, async () => {
  if (props.view === 'page') {
    return { page: await queryCollection('pages').where('stem', 'LIKE', `${languageFolder(language, 'pages')}/%`).where('draft', '=', false).first() as PagesCollectionItem | null }
  }
  const postId = recent.value[0]?.postId
  return { post: postId === undefined ? null : await queryCollection('posts').where('stem', 'LIKE', `${languageFolder(language, 'posts')}/%`).where('postId', '=', postId).first() as PostsCollectionItem | null }
})
const post = computed(() => data.value && 'post' in data.value ? data.value.post as PostCardItem | null : null)
const page = computed(() => data.value && 'page' in data.value ? data.value.page : null)
if (page.value) emit('found', inSite(`/${pageAddressName(page.value)}/`))
</script>

<template>
  <div>
    <template v-if="post">
      <PostPager :older="recent[1]" />
      <PostCard
        :post="post"
        full
      />
    </template>
    <PageArticle
      v-else-if="page"
      :page="page"
    />
    <p
      v-else
      class="py-5 text-muted"
    >
      {{ t('list.empty') }}
    </p>
  </div>
</template>
