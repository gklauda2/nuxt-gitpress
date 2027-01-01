<script setup lang="ts">
// The language is part of the address (`?lang=en`): another language is another screen.
definePageMeta({ layout: 'admin', key: route => route.fullPath })

const { t } = useI18n()
const editing = useEditingLanguage()
const store = usePostStore()
const router = useRouter()
const stray = useStrayCopies('post', POSTS_DIR)

const stem = String(useRoute().params.stem)
const isNew = stem === 'new'

const { data, status, error, refresh } = useLazyAsyncData(`admin-post-${editing.code}-${stem}`, async () => {
  // A new post gets the next free number.
  if (isNew) return { post: null, original: null, nextPostId: await store.nextPostId() }
  const post = await store.loadPost(stem)
  // A post that does not exist in this language yet is written for the first
  // time: it starts with what the main language says about it.
  const original = !post && !editing.isMain ? await store.loadOriginal(stem) : null
  if (!post && !original) {
    // Somebody may have renamed it since.
    const now = await stray.follow(stem)
    if (now) void router.replace({ path: `/post/${now}`, query: editing.queryOf(editing.code) })
    throw new Error(t('editor.post.notFound'))
  }
  return { post, original, nextPostId: 0 }
})

const title = computed(() => t(isNew ? 'editor.common.newPost' : 'editor.common.posts'))

useSeoMeta({ title: () => t('editor.pageTitle', { title: title.value }), robots: 'noindex' })
</script>

<template>
  <LoadedScreen
    v-slot="{ loaded }"
    :title="title"
    :data="data"
    :status="status"
    :error="error"
    :failed="t('editor.post.notLoadable')"
    :retry="refresh"
  >
    <PostScreen :loaded="loaded" />
  </LoadedScreen>
</template>
