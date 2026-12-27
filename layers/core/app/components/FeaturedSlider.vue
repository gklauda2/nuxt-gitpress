<script setup lang="ts">
// Addresses of the site, in the language of the page.
const inSite = useSitePath()

const { blog } = useAppConfig()
import type { FeaturedSlide } from '../composables/usePosts'

defineProps<{
  posts: FeaturedSlide[]
}>()

const { t } = useI18n()

// Content that moves on its own needs a way to stop it. The button does
// that, and people who asked their system for less motion get a slider that
// only moves when they move it.
const paused = ref(false)

onMounted(() => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) paused.value = true
})

// Hovering and keyboard focus only halt the slides for as long as they last.
// `stopOnInteraction` would end them for good without the button knowing.
const autoplay = computed(() => paused.value
  ? false
  : { delay: 7000, stopOnInteraction: false, stopOnMouseEnter: true, stopOnFocusIn: true })
</script>

<template>
  <div :class="blog.ui.slider.root">
    <UButton
      :icon="paused ? 'i-lucide-play' : 'i-lucide-pause'"
      :aria-label="paused ? t('slider.play') : t('slider.pause')"
      color="neutral"
      variant="solid"
      size="xs"
      :class="blog.ui.slider.toggle"
      @click="paused = !paused"
    />
    <UCarousel
      v-slot="{ item }"
      :items="posts"
      loop
      dots
      :autoplay="autoplay"
      :aria-label="t('slider.label')"
      :ui="{ dot: blog.ui.slider.dot }"
    >
      <NuxtLink
        :to="inSite(postPath(item))"
        :class="blog.ui.slider.slide"
        :style="item.featuredImage || item.image ? { backgroundImage: `url(${item.featuredImage || item.image})` } : undefined"
      >
        <span :class="blog.ui.slider.caption">
          <span :class="blog.ui.slider.title">{{ item.title }}</span>
          <span :class="blog.ui.slider.description">{{ item.description }}</span>
        </span>
      </NuxtLink>
    </UCarousel>
  </div>
</template>
