<script setup lang="ts">
import type { StoredPost } from '../../composables/usePostStore'

// The language is part of the address (`?lang=en`): another language is another screen.
definePageMeta({ layout: 'admin', key: route => route.fullPath })

const route = useRoute()
const editing = useEditingLanguage()
const store = usePostStore()
const { t } = useI18n()

const stemParam = String(route.params.stem)
const isNew = stemParam === 'new'

const { data: loaded, error: loadError } = await useAsyncData(`admin-post-${editing.code}-${stemParam}`, async () => {
  // A new post gets the next free number.
  if (isNew) return { post: null, original: null, nextPostId: await store.nextPostId() }
  const post = await store.loadPost(stemParam)
  // A post that does not exist in this language yet is written for the first
  // time: it starts with what the main language says about it.
  const original = !post && !editing.isMain ? await store.loadOriginal(stemParam) : null
  return { post, original, nextPostId: 0 }
})

if (loadError.value) {
  throw createError({ statusCode: 502, statusMessage: t('editor.post.notLoadable'), message: loadError.value.message, fatal: true })
}
if (!isNew && !loaded.value?.post && !loaded.value?.original) {
  throw createError({ statusCode: 404, statusMessage: t('editor.post.notFound'), fatal: true })
}

const draft = ref<PostDraft>(
  loaded.value?.post?.draft ?? loaded.value?.original ?? emptyDraft(loaded.value?.nextPostId ?? 1, new Date().toISOString().slice(0, 10))
)
// The version the draft is based on; `null` as long as the post is new.
const stored = ref<StoredPost | null>(loaded.value?.post?.stored ?? null)

const problemTexts = computed<Record<DraftProblem, string>>(() => ({
  title: t('editor.post.problems.title'),
  date: t('editor.post.problems.date'),
  slug: t('editor.post.problems.slug'),
  postId: t('editor.post.problems.postId')
}))
const problem = computed(() => draftProblem(draft.value))

const { dirty, saving, saveHint, saveDisabled, save } = useDraftSession({
  draft,
  canSave: store.canSave,
  problem: () => problem.value && problemTexts.value[problem.value],
  visible: (snapshot, before) => !snapshot.isDraft || (Boolean(stored.value) && !before.isDraft),
  storageKey: () => localDraftKey('post', editing.code, stored.value?.stem ?? stemParam),
  baseVersion: () => stored.value?.sha ?? '',
  // A new post keeps the number that is free now: the one in the copy may be taken since.
  adoptCopy: kept => (stored.value ? kept : { ...kept, postId: draft.value.postId }),
  async save(snapshot) {
    const before = stored.value?.stem
    const result = await store.savePost(snapshot, stored.value)
    const stemChanged = before !== result.stem
    stored.value = result
    // The address of the editor follows the file name, without reloading the post.
    if (stemChanged) window.history.replaceState(window.history.state, '', router.resolve({ path: `/post/${result.stem}`, query: editing.queryOf(editing.code) }).href)
  }
})

// In which other languages the post exists: asked for after the screen is there.
const router = useRouter()
const { data: translations } = useLazyAsyncData(`admin-post-languages-${editing.code}-${stemParam}`, () => isNew || !editing.multilingual ? Promise.resolve([] as string[]) : store.translationsOf(stemParam), { default: () => [] as string[], server: false })
const existing = computed(() => [...translations.value, ...(stored.value ? [editing.code] : [])])

const titleForLabels = computed(() => draft.value.title || t('editor.common.newPost'))

useSeoMeta({ title: () => t('editor.pageTitle', { title: titleForLabels.value }), robots: 'noindex' })
</script>

<template>
  <EditorScreen
    :title="titleForLabels"
    :dirty="dirty"
    :saving="saving"
    :save-hint="saveHint"
    :save-disabled="saveDisabled"
    @save="save"
  >
    <template #actions>
      <LanguageTabs
        :existing="existing"
        :path="stored ? `/post/${stored.stem}` : undefined"
        :disabled-hint="!stored && editing.isMain ? t('editor.languages.saveFirst') : undefined"
      />
      <!-- Where WordPress has "Stick to the top of the blog": next to Save.
           Both only change the draft; Save writes them with everything else. -->
      <UTooltip
        v-if="draft.featured && !draft.featuredImage"
        :text="t('editor.flags.noSliderImageHint')"
      >
        <!-- Narrow headers only have room for the icon; the text stays
             available to screen readers and in the tooltip. -->
        <UBadge
          color="warning"
          variant="subtle"
          icon="i-lucide-image-off"
          role="status"
          tabindex="0"
        >
          <span class="sr-only xl:not-sr-only">{{ t('editor.flags.noSliderImage') }}</span>
        </UBadge>
      </UTooltip>
      <PostFlagToggle
        flag="featured"
        :pressed="draft.featured"
        :post-title="titleForLabels"
        @toggle="draft.featured = $event"
      />
      <PostFlagToggle
        flag="pinned"
        :pressed="draft.pinned"
        :post-title="titleForLabels"
        @toggle="draft.pinned = $event"
      />
    </template>

    <template #edit>
      <!-- A new post would otherwise open with complaints about fields nobody
           has had the chance to fill yet. -->
      <PostEditColumn
        v-model="draft"
        :is-new="!stored"
        :linked="!editing.isMain"
        :problem="dirty ? problem : undefined"
      />
    </template>

    <template #preview="{ inert }">
      <PreviewColumn
        :subject="{ kind: 'post', draft }"
        :inert="inert"
      />
    </template>
  </EditorScreen>
</template>
