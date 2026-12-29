<script setup lang="ts">
// Addresses of the site, in the language of the page.
const inSite = useSitePath()

const { blog } = useAppConfig()
defineProps<{
  categories: string[]
  tags: string[]
}>()
</script>

<template>
  <div :class="blog.ui.terms.root">
    <p v-if="categories.length">
      {{ $t('post.categories') }}
      <template
        v-for="(name, index) in categories"
        :key="name"
      >
        <NuxtLink
          :to="inSite(termPath('category', name))"
          :class="blog.ui.terms.link"
          dir="auto"
        >{{ name }}</NuxtLink><span v-if="index < categories.length - 1">{{ $t('list.separator') }}<wbr></span>
      </template>
    </p>
    <p v-if="tags.length">
      {{ $t('post.tags') }}
      <template
        v-for="(name, index) in tags"
        :key="name"
      >
        <NuxtLink
          :to="inSite(termPath('tag', name))"
          :class="blog.ui.terms.link"
          dir="auto"
        >{{ name }}</NuxtLink><span v-if="index < tags.length - 1">{{ $t('list.separator') }}<wbr></span>
      </template>
    </p>
  </div>
</template>
