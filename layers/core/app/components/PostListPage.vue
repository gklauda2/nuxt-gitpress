<script setup lang="ts">
// Addresses of the site, in the language of the page.
const inSite = useSitePath()

const props = defineProps<{
  page: number
}>()

const { t } = useI18n()
const settings = await useBlogSettings()
const pageTo = (target: number) => inSite(listPath(target))
const load = usePostListLoader(settings.value.postsPerPage, pageTo)
const list = await usePostListPage(props.page, settings.value.postsPerPage)

// The slider is on the home page only, so only that page loads its posts.
const featured = props.page === 1 ? await useFeaturedPosts() : undefined

if (props.page > pageCount(list.value.total, settings.value.postsPerPage)) {
  throw createError({ statusCode: 404, statusMessage: t('error.pageNotFound'), fatal: true })
}

// The home page exists in every language of the blog.
if (props.page === 1) {
  useTranslations(() => Object.fromEntries(blogLanguages.map(code => [code, '/'])), () => '/')
  useMarkdownPage(() => inSite('/'))
}

const pageTitle = props.page > 1 ? `${t('list.pageTitle', { page: props.page })} – ${settings.value.title}` : settings.value.title
useSeoMeta({
  title: pageTitle,
  ogTitle: pageTitle,
  description: settings.value.tagline
})
</script>

<template>
  <div>
    <FeaturedSlider
      v-if="featured?.length"
      :posts="featured"
    />
    <PostList
      :posts="list.posts"
      :page="page"
      :per-page="settings.postsPerPage"
      :total="list.total"
      :page-to="pageTo"
      :load="load"
    />
  </div>
</template>
