<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { PageSummary } from '../composables/usePageStore'

definePageMeta({ layout: 'admin' })

const { t } = useI18n()
// Texts of the blog run in the direction of their language, not of the interface.
const { direction } = useEditingLanguage()
const publicAddress = await usePublicAddress()
const language = useInterfaceLanguage()
const toast = useToast()
const { afterSaving } = usePublishRights()

const store = usePageStore()
const { data: loaded, status, error } = useLazyAsyncData('admin-pages', () => store.listPages())
const loading = computed(() => status.value === 'idle' || status.value === 'pending')

const stray = useStrayCopies('page', PAGES_DIR)
watch(loaded, (found) => {
  if (found?.length) void stray.gather(found.map(entry => entry.stem))
})

// The list lives here after loading: deleting changes it in place.
const pages = ref<PageSummary[]>([])
watch(loaded, (found) => {
  pages.value = found ?? []
}, { immediate: true })

const nameOf = (page: PageSummary) => page.title || page.stem
const sorted = computed(() => [...pages.value].sort((a, b) => nameOf(a).localeCompare(nameOf(b), language.value)))

const columns = computed<TableColumn<PageSummary>[]>(() => [
  { id: 'title', header: t('editor.post.fields.title'), meta: { class: { td: 'whitespace-normal' } } },
  { id: 'address', header: t('editor.pages.address') },
  { id: 'actions', header: t('editor.common.actions'), meta: { class: { th: 'text-end' } } }
])

const readOnlyHint = useReadOnlyHint()

// Deleting asks first; the dialog names the page.
const table = ref<HTMLElement>()
const deleteCandidate = ref<PageSummary>()
const deleteOpen = ref(false)
const deleting = ref(false)

function askDelete(page: PageSummary) {
  deleteCandidate.value = page
  deleteOpen.value = true
}

async function confirmDelete() {
  const page = deleteCandidate.value
  if (!page || deleting.value) return
  deleting.value = true
  const index = sorted.value.findIndex(entry => entry.stem === page.stem)
  try {
    await store.deletePage(page.stored, nameOf(page))
    stray.drop(page.stem)
    pages.value = pages.value.filter(entry => entry.stem !== page.stem)
    deleteOpen.value = false
    // The toast is a live region: it also tells a screen reader that the page is gone.
    toast.add({ title: t('editor.pages.deleted', { title: nameOf(page) }), description: afterSaving(!page.isDraft), color: 'success', icon: 'i-lucide-check' })
    // The row with the focus is gone: go on at the one that took its place.
    await nextTick()
    focusAfterRemoval(table.value, '[data-row-link]', index, document.getElementById('admin-new-page'))
  } catch (error) {
    toast.add({
      title: t('editor.pages.deleteFailed'),
      description: error instanceof Error ? error.message : t('editor.common.unknownError'),
      color: 'error',
      icon: 'i-lucide-triangle-alert',
      duration: 0
    })
  } finally {
    deleting.value = false
  }
}

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.common.pages') }), robots: 'noindex' })
</script>

<template>
  <AdminPanel :title="t('editor.common.pages')">
    <template #actions>
      <UButton
        id="admin-new-page"
        to="/page/new"
        icon="i-lucide-plus"
        size="sm"
      >
        {{ t('editor.pages.new') }}
      </UButton>
    </template>

    <ViewOnlyNotice />

    <UAlert
      v-if="error"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="t('editor.pages.loadFailed')"
      :description="error.message"
    />

    <div
      v-else
      ref="table"
    >
      <UTable
        :data="sorted"
        :columns="columns"
        :caption="t('editor.pages.caption')"
        :loading="loading"
        :empty="t('editor.pages.empty')"
        class="rounded-md border border-default"
        :ui="stackedTable"
      >
        <template #loading>
          <TableSkeleton
            :label="t('editor.common.loading')"
            :rows="5"
          />
        </template>

        <template #title-cell="{ row }">
          <NuxtLink
            :to="`/page/${row.original.stem}`"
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

        <template #address-cell="{ row }">
          <CellLabel :label="t('editor.pages.address')" />
          <code>/{{ row.original.stem }}</code>
        </template>

        <template #actions-cell="{ row }">
          <RowActions
            :name="nameOf(row.original)"
            :edit-to="`/page/${row.original.stem}`"
            :view-to="publicAddress(`/${row.original.stem}/`)"
            :delete-disabled-hint="readOnlyHint"
            @delete="askDelete(row.original)"
          />
        </template>
      </UTable>
    </div>

    <ConfirmDeleteModal
      v-model:open="deleteOpen"
      :title="t('editor.pages.confirmDeleteTitle')"
      :description="t('editor.pages.confirmDelete', { title: deleteCandidate ? nameOf(deleteCandidate) : '' })"
      :loading="deleting"
      @confirm="confirmDelete"
    />
  </AdminPanel>
</template>
