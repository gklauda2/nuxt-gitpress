<script setup lang="ts">
import type { PostCardItem } from '../composables/usePosts'

const props = defineProps<{
  // A list entry comes with its excerpt (or its text, if it has no excerpt
  // marker), the single view with text, categories and tags.
  post: PostCardItem
  // Single view: full text, categories and tags, no link in the title.
  full?: boolean
  // First post on the screen: its images are what a visitor sees first.
  lead?: boolean
}>()

// The first image of the first post is usually the largest thing on the
// screen. Loaded lazily like the others, it would start late and hold the
// page back: it is loaded at once and before the rest (see ContentMedia).
if (props.lead || props.full) provide(LEAD_IMAGE, { claimed: false })

const language = useBlogLanguage()
const { blog } = useAppConfig()

const to = computed(() => postPath(props.post))
const hasMore = computed(() => !props.full && !!props.post.excerpt)
</script>

<template>
  <!-- The single view is what the search index reads (modules/prerender.ts);
       the file name goes along so that the editor can open the post a hit
       belongs to. -->
  <UBlogPost
    :as="{ title: full ? 'h1' : 'h2' }"
    :date="post.date"
    :orientation="blog.postOrientation"
    variant="naked"
    :ui="blog.ui.post"
    :data-pagefind-body="full ? '' : undefined"
    :data-pagefind-meta="full ? 'kind[data-kind], stem[data-stem]' : undefined"
    :data-kind="full ? 'post' : undefined"
    :data-stem="full ? post.stem : undefined"
    :data-pinned="post.pinned && !full ? '' : undefined"
  >
    <template #title>
      <template v-if="full">
        {{ post.title }}
      </template>
      <NuxtLink
        v-else
        :to="to"
        :class="blog.ui.post.titleLink"
      >
        {{ post.title }}
      </NuxtLink>
    </template>

    <template #date>
      {{ formatPostDate(post.date, language) }}
    </template>

    <template #description>
      <img
        v-if="post.image"
        :src="post.imageThumb ?? post.image"
        alt=""
        :width="post.imageWidth"
        :height="post.imageHeight"
        :loading="lead || full ? 'eager' : 'lazy'"
        :class="blog.ui.post.image"
      >
      <ContentRenderer
        :value="post"
        :excerpt="!full"
        :prose="false"
        :components="contentComponents"
      />
    </template>

    <template
      v-if="hasMore || full"
      #footer
    >
      <NuxtLink
        v-if="hasMore"
        :to="to"
        :class="blog.ui.post.more"
      >
        {{ $t('post.readMore') }}
      </NuxtLink>

      <PostTerms
        v-if="full"
        :categories="post.categories ?? []"
        :tags="post.tags ?? []"
      />
    </template>
  </UBlogPost>
</template>
