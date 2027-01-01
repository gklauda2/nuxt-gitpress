<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { PostEntry, PostFlag, PostSummary } from '../composables/usePostStore'

definePageMeta({ layout: 'admin' })

const { t } = useI18n()
// Texts of the blog run in the direction of their language, not of the interface.
const { direction } = useEditingLanguage()
const publicAddress = await usePublicAddress()
const language = useInterfaceLanguage()
const toast = useToast()
const { rights, afterSaving } = usePublishRights()

const store = usePostStore()
// The names of all posts come in one request and without waiting for it:
// the page is there at once. The content is only asked for by the page shown,
// and comes from the build where a post has not changed since.
const PAGE_SIZE = 25
const { data: entries, error: listError, status } = useLazyAsyncData('admin-post-entries', () => store.listEntries(), { default: () => [] as PostEntry[] })

// What has been read so far, by file name: the star, the pin and deleting change it in place.
const posts = reactive(new Map<string, PostSummary>())

const stray = useStrayCopies('post', POSTS_DIR)
watch(entries, (found) => {
  if (found.length) void stray.gather(found.map(entry => entry.stem))
})

const page = ref(1)
const pageEntries = computed(() => entries.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))

// The next page begins at the top, not where the buttons are.
function toTop() {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  table.value?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' })
}

const reading = ref(false)
const readError = ref<Error>()
let readRun = 0
watch(pageEntries, async (shown) => {
  const missing = shown.filter(entry => !posts.has(entry.stem))
  const run = ++readRun
  if (!missing.length) {
    reading.value = false
    return
  }
  reading.value = true
  try {
    for (const post of await store.loadSummaries(missing)) posts.set(post.stem, post)
    readError.value = undefined
  } catch (error) {
    readError.value = error instanceof Error ? error : new Error(String(error))
  } finally {
    if (run === readRun) reading.value = false
  }
}, { immediate: true })

const error = computed(() => listError.value ?? readError.value)
const loading = computed(() => status.value === 'pending' || reading.value)

// Newest first, as "All posts" in WordPress; a pinned post keeps its place by date here.
const visible = computed(() => sortByDate(pageEntries.value.flatMap(entry => posts.get(entry.stem) ?? [])))

const columns = computed<TableColumn<PostSummary>[]>(() => [
  { id: 'flags', header: t('editor.posts.columns.flags'), meta: { class: { th: 'w-0', td: 'md:w-0 max-md:col-span-1 max-md:pe-0' } } },
  { id: 'title', header: t('editor.post.fields.title'), meta: { class: { td: 'whitespace-normal max-md:col-span-1 max-md:ps-2' } } },
  { id: 'categories', header: t('editor.post.fields.categories'), meta: { class: { td: 'whitespace-normal' } } },
  { id: 'date', header: t('editor.post.fields.date') },
  { id: 'actions', header: t('editor.common.actions'), meta: { class: { th: 'text-end' } } }
])

const readOnlyHint = useReadOnlyHint()
const nameOf = (post: PostSummary) => post.title || post.stem

function errorToast(title: string, error: unknown) {
  toast.add({
    title,
    description: error instanceof Error ? error.message : t('editor.common.unknownError'),
    color: 'error',
    icon: 'i-lucide-triangle-alert',
    duration: 0
  })
}

// The switch a row is busy writing, as `<stem>:<flag>`.
const switching = ref(new Set<string>())

/**
 * The star and the pin save at once, as one commit each. The row shows the
 * new state immediately and goes back to the old one if the save fails.
 */
async function setFlag(post: PostSummary, flag: PostFlag, value: boolean) {
  const key = `${post.stem}:${flag}`
  if (switching.value.has(key) || !store.canSave.value) return
  // One write per file at a time: the second would be based on a version
  // that the first is just replacing, and GitHub would reject it.
  if ([...switching.value].some(entry => entry.startsWith(`${post.stem}:`))) return
  switching.value.add(key)

  const replace = (next: PostSummary) => posts.set(post.stem, next)
  replace({ ...post, [flag]: value })
  try {
    replace(await store.setFlag(post, flag, value))
    const done: Record<PostFlag, string> = {
      featured: value ? t('editor.flags.featuredOn', { title: nameOf(post) }) : t('editor.flags.featuredOff', { title: nameOf(post) }),
      pinned: value ? t('editor.flags.pinnedOn', { title: nameOf(post) }) : t('editor.flags.pinnedOff', { title: nameOf(post) })
    }
    toast.add({ title: done[flag], description: afterSaving(!post.isDraft), color: 'success', icon: 'i-lucide-check' })
  } catch (error) {
    replace(post)
    errorToast(t('editor.post.notSaved'), error)
  } finally {
    switching.value.delete(key)
  }
}

// Deleting asks first; the dialog names the post.
const table = ref<HTMLElement>()
const deleteCandidate = ref<PostSummary>()
const deleteOpen = ref(false)
const deleting = ref(false)

function askDelete(post: PostSummary) {
  deleteCandidate.value = post
  deleteOpen.value = true
}

async function confirmDelete() {
  const post = deleteCandidate.value
  if (!post || deleting.value) return
  deleting.value = true
  const index = visible.value.findIndex(entry => entry.stem === post.stem)
  try {
    await store.deletePost(post.stored, nameOf(post))
    stray.drop(post.stem)
    entries.value = entries.value.filter(entry => entry.stem !== post.stem)
    posts.delete(post.stem)
    deleteOpen.value = false
    // The toast is a live region: it also tells a screen reader that the post is gone.
    toast.add({ title: t('editor.posts.deleted', { title: nameOf(post) }), description: afterSaving(!post.isDraft), color: 'success', icon: 'i-lucide-check' })
    // The row with the focus is gone: go on at the one that took its place.
    await nextTick()
    focusAfterRemoval(table.value, '[data-row-link]', index, document.getElementById('admin-new-post'))
  } catch (error) {
    errorToast(t('editor.posts.deleteFailed'), error)
  } finally {
    deleting.value = false
  }
}

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.common.posts') }), robots: 'noindex' })
</script>

<template>
  <AdminPanel :title="t('editor.common.posts')">
    <template #actions>
      <UButton
        id="admin-new-post"
        to="/post/new"
        icon="i-lucide-plus"
        size="sm"
      >
        {{ t('editor.common.newPost') }}
      </UButton>
    </template>

    <ViewOnlyNotice />
    <WaitingChanges v-if="rights?.limited && rights.isOwner && !rights.everyone" />

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="t('editor.posts.loadFailed')"
      :description="error.message"
    />

    <template v-else>
      <!-- Opens the search window of the administration (AdminSearch.vue):
           it looks through the whole text of the posts, not only this page. -->
      <UContentSearchButton
        :collapsed="false"
        :label="t('editor.posts.search')"
        class="w-full max-w-sm"
      />

      <div
        ref="table"
        class="scroll-mt-20"
      >
        <UTable
          :data="visible"
          :columns="columns"
          :caption="t('editor.posts.caption')"
          :loading="loading"
          :empty="t('editor.posts.empty')"
          class="rounded-md border border-default"
          :ui="stackedTable"
        >
          <template #loading>
            <TableSkeleton :label="t('editor.posts.loading')" />
          </template>

          <template #flags-cell="{ row }">
            <div class="flex gap-0.5">
              <PostFlagToggle
                flag="featured"
                :pressed="row.original.featured"
                :post-title="nameOf(row.original)"
                :loading="switching.has(`${row.original.stem}:featured`)"
                :disabled-hint="readOnlyHint"
                @toggle="setFlag(row.original, 'featured', $event)"
              />
              <PostFlagToggle
                flag="pinned"
                :pressed="row.original.pinned"
                :post-title="nameOf(row.original)"
                :loading="switching.has(`${row.original.stem}:pinned`)"
                :disabled-hint="readOnlyHint"
                @toggle="setFlag(row.original, 'pinned', $event)"
              />
            </div>
          </template>

          <template #title-cell="{ row }">
            <NuxtLink
              :to="`/post/${row.original.stem}`"
              data-row-link
              :dir="direction"
              class="font-medium text-highlighted hover:underline"
            >{{ nameOf(row.original) }}</NuxtLink>
            <UBadge
              v-if="row.original.isDraft"
              color="warning"
              variant="subtle"
              size="sm"
              class="ms-2"
            >
              {{ t('editor.post.draftBadge') }}
            </UBadge>
          </template>

          <template #categories-cell="{ row }">
            <CellLabel :label="t('editor.post.fields.categories')" />
            <span
              v-if="row.original.categories.length"
              :dir="direction"
            >{{ row.original.categories.join(', ') }}</span>
            <template v-else>
              <span aria-hidden="true">–</span>
              <span class="sr-only">{{ t('editor.posts.noCategories') }}</span>
            </template>
          </template>

          <template #date-cell="{ row }">
            <CellLabel :label="t('editor.post.fields.date')" />
            <time :datetime="row.original.date">{{ formatPostDate(row.original.date, language) }}</time>
          </template>

          <template #actions-cell="{ row }">
            <RowActions
              :name="nameOf(row.original)"
              :edit-to="`/post/${row.original.stem}`"
              :view-to="publicAddress(postPath({ postId: row.original.postId, stem: row.original.stem }))"
              :delete-disabled-hint="readOnlyHint"
              @delete="askDelete(row.original)"
            />
          </template>
        </UTable>
      </div>

      <UPagination
        v-if="entries.length > PAGE_SIZE"
        v-model:page="page"
        :total="entries.length"
        :items-per-page="PAGE_SIZE"
        class="flex justify-center"
        @update:page="toTop"
      />
    </template>

    <ConfirmDeleteModal
      v-model:open="deleteOpen"
      :title="t('editor.posts.confirmDeleteTitle')"
      :description="t('editor.posts.confirmDelete', { title: deleteCandidate ? nameOf(deleteCandidate) : '' })"
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </AdminPanel>
</template>
