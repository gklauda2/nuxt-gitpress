<script setup lang="ts">
// The other languages of the blog, as links. They are part of the built
// page, so a search engine finds every language from every page. The built
// page links to the home page of each language: the sidebar is rendered
// while the page beside it is still loading and has not said yet in which
// languages it exists (the line below a post does, see
// `TranslationLinks.vue`). In the browser the links lead to this very page
// where it exists in the language.
const { blog } = useAppConfig()
const links = useLanguageLinks()
const { remember } = useLanguageChoice()

const settled = ref(false)
onMounted(() => {
  settled.value = true
})
</script>

<template>
  <ul :class="blog.ui.language.list">
    <li
      v-for="link in links"
      :key="link.code"
    >
      <NuxtLink
        :to="settled ? link.to : link.home"
        :lang="link.code"
        :hreflang="link.code"
        :class="blog.ui.language.link"
        @click="remember(link.code)"
      >{{ link.name }}</NuxtLink>
    </li>
  </ul>
</template>
