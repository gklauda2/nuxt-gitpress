<script setup lang="ts">
import type { StoredPost } from '../composables/usePostStore'

// The screen on which a post is written.
export interface LoadedPost {
  post: { draft: PostDraft, stored: StoredPost } | null
  // What the main language says, for a post that does not exist in this one yet.
  original: PostDraft | null
  nextPostId: number
}

const props = defineProps<{
  loaded: LoadedPost
}>()

const route = useRoute()
const editing = useEditingLanguage()
const store = usePostStore()
const { t } = useI18n()

const stemParam = String(route.params.stem)
const isNew = stemParam === 'new'

const draft = ref<PostDraft>(
  props.loaded.post?.draft ?? { ...props.loaded.original ?? emptyDraft(props.loaded.nextPostId, new Date().toISOString().slice(0, 10)), isDraft: true }
)
// The version the draft is based on; `null` as long as the post is new.
const stored = ref<StoredPost | null>(props.loaded.post?.stored ?? null)

const problemTexts = computed<Record<DraftProblem, string>>(() => ({
  title: t('editor.post.problems.title'),
  date: t('editor.post.problems.date'),
  slug: t('editor.post.problems.slug'),
  postId: t('editor.post.problems.postId')
}))
const problem = computed(() => draftProblem(draft.value))

const session = useDraftSession({
  draft,
  canSave: store.canSave,
  problem: () => problem.value && problemTexts.value[problem.value],
  visible: (snapshot, before) => !snapshot.isDraft || (Boolean(stored.value) && !before.isDraft),
  storageKey: () => localDraftKey('post', editing.code, stored.value?.stem ?? stemParam),
  baseVersion: () => stored.value?.sha ?? '',
  // A new post keeps the number that is free now: the one in the copy may be
  // taken since. Whether it is online is not for a copy to say.
  adoptCopy: kept => ({ ...kept, isDraft: draft.value.isDraft, ...(stored.value ? {} : { postId: draft.value.postId }) }),
  async save(snapshot) {
    const before = stored.value?.stem
    const result = await store.savePost(snapshot, stored.value)
    const stemChanged = before !== result.stem
    stored.value = result
    // The address of the editor follows the file name, without reloading the post.
    if (stemChanged) window.history.replaceState(window.history.state, '', router.resolve({ path: `/post/${result.stem}`, query: editing.queryOf(editing.code) }).href)
  }
})
const { dirty, saving, saveHint, saveDisabled, save } = session
const { actions, publish, unpublish } = usePublishActions({ draft, stored, session })

// Earlier versions: listed below the details, opened in place of the preview.
const versions = useVersions({ dir: POSTS_DIR, draft, stored, dirty, read: draftFromFile, restored: restoredPost })
const { pane, openVersion, closeVersion, restoreVersion } = useVersionPane(versions)

// In which other languages the post exists: asked for after the screen is there.
const router = useRouter()
const { data: translations } = useLazyAsyncData(`admin-post-languages-${editing.code}-${stemParam}`, () => isNew || !editing.multilingual ? Promise.resolve([] as string[]) : store.translationsOf(stemParam), { default: () => [] as string[], server: false })
const existing = computed(() => [...translations.value, ...(stored.value ? [editing.code] : [])])

const titleForLabels = computed(() => draft.value.title || t('editor.common.newPost'))

useSeoMeta({ title: () => t('editor.pageTitle', { title: titleForLabels.value }), robots: 'noindex' })
</script>

<template>
  <EditorScreen
    v-model:pane="pane"
    :title="titleForLabels"
    :dirty="dirty"
    :saving="saving"
    :save-hint="saveHint"
    :save-disabled="saveDisabled"
    :publish="actions"
    @save="save()"
    @publish="publish"
    @unpublish="unpublish"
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
      >
        <VersionList
          v-if="stored"
          :versions="versions"
          @show="openVersion"
        />
      </PostEditColumn>
    </template>

    <template #preview="{ inert }">
      <VersionColumn
        v-if="versions.selected"
        :versions="versions"
        kind="post"
        :inert="inert"
        @close="closeVersion"
        @restore="restoreVersion"
      />
      <!-- Kept while a version is open: the page in it need not load again. -->
      <PreviewColumn
        v-show="!versions.selected"
        :subject="{ kind: 'post', draft }"
        :inert="inert"
      />
    </template>
  </EditorScreen>
</template>
