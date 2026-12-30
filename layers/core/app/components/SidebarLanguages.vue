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

// Column by column, so the order in the page is the one that is read.
const columns = computed(() => languageColumns(links.value))
const place = (index: number) => {
  const { first } = columns.value
  if (!first) return undefined
  return { gridArea: index < first ? `${index + 1} / 1` : `${index - first + 1} / 2` }
}

const settled = ref(false)
onMounted(() => {
  settled.value = true
})
</script>

<template>
  <ul :class="[blog.ui.language.list, columns.first && blog.ui.language.columns]">
    <li
      v-for="(link, index) in columns.links"
      :key="link.code"
      :style="place(index)"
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
