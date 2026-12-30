<script setup lang="ts">
// Addresses of the site, in the language of the page.
const inSite = useSitePath()

import type { PostCardItem } from '../composables/usePosts'
import { NuxtLink } from '#components'
import ImageZoomLink from './ImageZoomLink.vue'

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
// On the post itself a click on an image opens it in full size.
if (props.full) provide(IMAGE_ZOOM, true)

const language = useBlogLanguage()
const { blog } = useAppConfig()

const to = computed(() => inSite(postPath(props.post)))
const hasMore = computed(() => !props.full && !!props.post.excerpt)
// "Read more" leads to where the excerpt ended (see modules/public-content.ts);
// title and picture lead to the top of the post.
const moreTo = computed(() => `${to.value}#more-${props.post.postId}`)

// The width the settings give the picture on the post itself.
const { data: settings } = useNuxtData<{ postImageWidth?: number }>('blog-settings')
const ownWidth = computed(() => props.full ? settings.value?.postImageWidth ?? undefined : undefined)
const ownStyle = computed(() => {
  if (!ownWidth.value) return undefined
  const width = Math.min(ownWidth.value, props.post.imageWidth || ownWidth.value)
  return { float: 'inline-start', width: `min(100%, ${width}px)`, maxWidth: '100%', marginBlock: '0.35rem 0.75rem', marginInline: `0 ${floatMargin(width)}` } as const
})

const imageSizes = computed(() => {
  if (ownWidth.value) return `min(100vw, ${ownWidth.value}px)`
  return props.full ? blog.postImageSizes.post : blog.postImageSizes.list
})

// In a list the picture leads to the post, like the title, and stays out of
// the way of keyboard and screen reader, which have that title already. On
// the post itself it opens in full size: what is shown is a small version,
// often too small to read.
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
      <component
        :is="full ? ImageZoomLink : NuxtLink"
        v-if="post.image && ownWidth !== 0"
        v-bind="full ? { src: post.image, width: post.imageWidth } : { 'to': to, 'tabindex': -1, 'aria-hidden': true }"
      >
        <img
          :src="post.imageThumb ?? post.image"
          :srcset="imageSizes ? post.imageSrcset : undefined"
          :sizes="imageSizes && post.imageSrcset ? imageSizes : undefined"
          alt=""
          :width="post.imageWidth"
          :height="post.imageHeight"
          :loading="lead || full ? 'eager' : 'lazy'"
          :class="blog.ui.post.image"
          :style="ownStyle"
        >
      </component>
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
        :to="moreTo"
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
