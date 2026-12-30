<script setup lang="ts">
import type { StoredFile } from '../composables/useContentFiles'

// The screen on which a page is written.
export interface LoadedPage {
  page: { draft: PageDraft, stored: StoredFile } | null
  // The page exists in the main language, but not in this one yet.
  fresh: boolean
  // The slugs of all pages: two cannot share one.
  slugs: string[]
}

const props = defineProps<{
  loaded: LoadedPage
}>()

const route = useRoute()
const router = useRouter()
const editing = useEditingLanguage()
const store = usePageStore()
const { t } = useI18n()

const stemParam = String(route.params.stem)
const isNew = stemParam === 'new'

const draft = ref<PageDraft>(props.loaded.page?.draft ?? { ...emptyPageDraft(), slug: props.loaded.fresh ? stemParam : '', isDraft: true })
// The version the draft is based on; `null` as long as the page is new.
const stored = ref<StoredFile | null>(props.loaded.page?.stored ?? null)

// Slugs of all pages but this one.
const otherSlugs = computed(() => props.loaded.slugs.filter(slug => slug !== stored.value?.stem))

const problem = computed(() => pageDraftProblem(draft.value, otherSlugs.value))
const problemTexts = computed<Record<PageDraftProblem, string>>(() => ({
  title: t('editor.post.problems.title'),
  slug: t('editor.page.problems.slug'),
  reserved: t('editor.page.problems.reserved', { slug: draft.value.slug }),
  taken: t('editor.page.problems.taken')
}))

const session = useDraftSession({
  draft,
  canSave: store.canSave,
  problem: () => problem.value && problemTexts.value[problem.value],
  visible: (snapshot, before) => !snapshot.isDraft || (Boolean(stored.value) && !before.isDraft),
  storageKey: () => localDraftKey('page', editing.code, stored.value?.stem ?? stemParam),
  baseVersion: () => stored.value?.sha ?? '',
  adoptCopy: kept => ({ ...kept, isDraft: draft.value.isDraft }),
  async save(snapshot) {
    // A changed slug moves the file: the store creates the new one and removes the old one.
    const before = stored.value?.stem
    const result = await store.savePage(snapshot, stored.value)
    const stemChanged = before !== result.stem
    stored.value = result
    // The address of the editor follows the file name, without reloading the page.
    if (stemChanged) window.history.replaceState(window.history.state, '', router.resolve({ path: `/page/${result.stem}`, query: editing.queryOf(editing.code) }).href)
  }
})
const { dirty, saving, saveHint, saveDisabled, save } = session
const { actions, publish, unpublish } = usePublishActions({ draft, stored, session })

// Earlier versions: listed below the details, opened in place of the preview.
const versions = useVersions({ dir: PAGES_DIR, draft, stored, dirty, read: pageDraftFromFile, restored: restoredPage })
const { pane, openVersion, closeVersion, restoreVersion } = useVersionPane(versions)

// In which other languages the page exists: asked for after the screen is there.
const { data: translations } = useLazyAsyncData(`admin-page-languages-${editing.code}-${stemParam}`, () => isNew || !editing.multilingual ? Promise.resolve([] as string[]) : store.translationsOf(stemParam), { default: () => [] as string[], server: false })
const existing = computed(() => [...translations.value, ...(stored.value ? [editing.code] : [])])

const titleForLabels = computed(() => draft.value.title || t('editor.pages.new'))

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
        :path="stored ? `/page/${stored.stem}` : undefined"
        :disabled-hint="!stored && editing.isMain ? t('editor.languages.saveFirst') : undefined"
      />
    </template>

    <template #edit>
      <!-- A new page would otherwise open with complaints about fields nobody
           has had the chance to fill yet. -->
      <PageEditColumn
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
      </PageEditColumn>
    </template>

    <template #preview="{ inert }">
      <VersionColumn
        v-if="versions.selected"
        :versions="versions"
        kind="page"
        :inert="inert"
        @close="closeVersion"
        @restore="restoreVersion"
      />
      <!-- Kept while a version is open: the page in it need not load again. -->
      <PreviewColumn
        v-show="!versions.selected"
        :subject="{ kind: 'page', draft }"
        :inert="inert"
      />
    </template>
  </EditorScreen>
</template>
