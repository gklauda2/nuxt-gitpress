<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import type { LoadedCategories, StoredCategories } from '../composables/useCategoryStore'

// The categories as a tree, modelled on the categories screen of WordPress.
// A category is moved by dragging it onto another one or with the buttons of
// its row; the tree is collected and written as one file.
const props = defineProps<{
  loaded: LoadedCategories
}>()

const { t, locale } = useI18n()
const toast = useToast()
const { afterSaving } = usePublishRights()
// Where a category landed is only visible; the announcer says it to screen readers.
const { polite: announce } = useAnnouncer()

const store = useCategoryStore()
// The names run in the direction of their language, not of the interface.
const { code, direction } = useEditingLanguage()

// The posts take longer than the tree, which does not wait for them: until
// they are there only the counts are missing.
const { data: posts, status: postsStatus, error: postsError, refresh: retryPosts } = useLazyAsyncData(`admin-categories-posts-${code}`, () => store.loadPosts(), { default: () => [] as PostTerms[] })
const counted = computed(() => postsStatus.value === 'success')
const counting = computed(() => !counted.value && postsStatus.value !== 'error')
// The turning signs at the counts are only visible: the same in words.
onMounted(() => {
  watch(postsStatus, (status) => {
    if (status === 'error') announce(t('editor.posts.loadFailed'))
    else if (counting.value) announce(t('editor.posts.loading'))
  }, { immediate: true })
})
const usedNames = computed(() => posts.value.flatMap(post => post.categories))

// What the file says, completed by the categories only posts name: this is
// what "saved" means here, so that opening the screen alone is no change.
const completed = (list: CategoryEntry[]) => normalizeCategories(list, usedNames.value, locale.value)
const savedEntries = ref<CategoryEntry[]>(completed(props.loaded.entries))
const stored = ref<StoredCategories>(props.loaded.stored)
const entries = ref<CategoryEntry[]>(savedEntries.value)
// What was changed before the posts arrived stays changed.
watch(usedNames, () => {
  savedEntries.value = completed(savedEntries.value)
  entries.value = completed(entries.value)
})

const rows = computed(() => categoryRows(categoryTree(entries.value, posts.value, locale.value)))
const dirty = computed(() => JSON.stringify(entries.value) !== JSON.stringify(savedEntries.value))

// Posts that carry the category itself. While there are any, it cannot leave
// the tree: it would be back at the top with the next load.
const ownCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const name of usedNames.value) counts.set(termSlug(name), (counts.get(termSlug(name)) ?? 0) + 1)
  return counts
})
const ownCount = (name: string) => ownCounts.value.get(termSlug(name)) ?? 0
const removable = (name: string) => counted.value && ownCount(name) === 0
function removeHint(name: string): string {
  if (counting.value) return t('editor.posts.loading')
  if (!counted.value) return t('editor.posts.loadFailed')
  return ownCount(name) ? t('editor.categories.removeBlocked', { count: ownCount(name) }) : t('editor.categories.remove')
}

const readOnlyHint = useReadOnlyHint()

function errorToast(title: string, error: unknown) {
  toast.add({
    title,
    description: error instanceof Error ? error.message : t('editor.common.unknownError'),
    color: 'error',
    icon: 'i-lucide-triangle-alert',
    duration: 0
  })
}

// --- Moving ------------------------------------------------------------------

const list = ref<HTMLElement>()

function rowElement(name: string): HTMLElement | null {
  return list.value?.querySelector<HTMLElement>(`[data-category="${CSS.escape(termSlug(name))}"]`) ?? null
}

function announceMove(name: string) {
  const row = rows.value.find(entry => entry.name === name)
  if (!row) return
  const place = { name, position: row.index + 1, total: row.siblings }
  announce(row.parent ? t('editor.categories.movedBelow', { ...place, parent: row.parent }) : t('editor.categories.movedTop', place))
}

/** The buttons of a row: one step. The focus stays with the category. */
async function shift(name: string, step: CategoryShift) {
  entries.value = shiftCategory(entries.value, name, step)
  announceMove(name)
  // Moving the row in the document can drop the focus, and the button just
  // used may be disabled now: take the first one of the row that still works.
  await nextTick()
  const row = rowElement(name)
  const same = row?.querySelector<HTMLButtonElement>(`[data-shift="${step}"]`)
  ;(same && !same.disabled ? same : row?.querySelector<HTMLButtonElement>('[data-shift]:not(:disabled)'))?.focus()
}

// Drag and drop with the mouse, on the browser's own events.
const dragName = ref<string>()
const dropTarget = ref<{ name: string, drop: CategoryDrop }>()
// A category cannot land in itself or below itself.
const dragBranch = computed(() => dragName.value ? categoryBranch(entries.value, termSlug(dragName.value)) : new Set<string>())

function onDragStart(name: string, event: DragEvent) {
  dragName.value = name
  if (!event.dataTransfer) return
  event.dataTransfer.effectAllowed = 'move'
  // Firefox only starts a drag that carries data.
  event.dataTransfer.setData('text/plain', name)
}

function onDragOver(name: string, event: DragEvent) {
  // Only categories of this list are moved here, not files or text from elsewhere.
  if (!dragName.value) return
  if (dragBranch.value.has(termSlug(name))) {
    dropTarget.value = undefined
    return
  }
  event.preventDefault()
  if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
  // The upper and the lower quarter of a row mean "in front of" and "behind"
  // it, the middle "into it".
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const at = (event.clientY - rect.top) / rect.height
  dropTarget.value = { name, drop: at < 0.25 ? 'before' : at > 0.75 ? 'after' : 'inside' }
}

function onDrop(event: DragEvent) {
  const name = dragName.value
  const target = dropTarget.value
  if (!name) return
  event.preventDefault()
  if (target) {
    entries.value = moveCategory(entries.value, name, target.name, target.drop)
    announceMove(name)
  }
  onDragEnd()
}

function onDragEnd() {
  dragName.value = undefined
  dropTarget.value = undefined
}

// --- Adding and removing -------------------------------------------------------

const newName = ref('')
const newNameTaken = computed(() => {
  const slug = termSlug(newName.value)
  return Boolean(slug) && entries.value.some(entry => termSlug(entry.name) === slug)
})
const canAdd = computed(() => Boolean(termSlug(newName.value)) && !newNameTaken.value)

async function add() {
  if (!canAdd.value) return
  const name = newName.value.trim()
  entries.value = addCategory(entries.value, name)
  newName.value = ''
  announce(t('editor.categories.added', { name }))
  await nextTick()
  rowElement(name)?.scrollIntoView({ block: 'nearest' })
}

async function remove(name: string) {
  const index = rows.value.findIndex(row => row.name === name)
  entries.value = removeCategory(entries.value, name)
  announce(t('editor.categories.removed', { name }))
  // The row with the focus is gone: go on at the one that took its place.
  await nextTick()
  const next = rows.value[Math.min(index, rows.value.length - 1)]
  const target = next ? rowElement(next.name)?.querySelector<HTMLElement>('[data-shift]:not(:disabled), [data-remove]') : undefined
  ;(target ?? document.querySelector<HTMLElement>('[data-category-name]'))?.focus()
}

// --- Saving ------------------------------------------------------------------

const saving = ref(false)

async function save() {
  if (saving.value || !dirty.value || !store.canSave.value) return
  saving.value = true
  const snapshot = entries.value
  try {
    stored.value = await store.saveCategories(snapshot, stored.value)
    // The posts may have arrived in the meantime.
    savedEntries.value = completed(snapshot)
    toast.add({ title: t('editor.categories.saved'), description: afterSaving(), color: 'success', icon: 'i-lucide-check' })
  } catch (error) {
    errorToast(t('editor.categories.notSaved'), error)
  } finally {
    saving.value = false
  }
}

function reset() {
  entries.value = savedEntries.value
  announce(t('editor.categories.resetDone'))
}

const saveHint = computed(() => {
  if (readOnlyHint.value) return readOnlyHint.value
  return dirty.value ? t('editor.categories.commitHint') : t('editor.categories.clean')
})

const hasUnsaved = computed(() => store.canSave.value && dirty.value)

useEventListener('beforeunload', (event: BeforeUnloadEvent) => {
  if (hasUnsaved.value) event.preventDefault()
})
onBeforeRouteLeave(() => {
  if (hasUnsaved.value && !window.confirm(t('editor.post.confirmLeave'))) return false
})
// Another language is the same screen with another query.
onBeforeRouteUpdate((to, from) => {
  if (to.fullPath !== from.fullPath && hasUnsaved.value && !window.confirm(t('editor.post.confirmLeave'))) return false
})

const SHIFTS: Array<{ step: CategoryShift, icon: string }> = [
  { step: 'up', icon: 'i-lucide-arrow-up' },
  { step: 'down', icon: 'i-lucide-arrow-down' },
  { step: 'out', icon: 'i-lucide-indent-decrease' },
  { step: 'in', icon: 'i-lucide-indent-increase' }
]
</script>

<template>
  <AdminPanel :title="t('editor.common.categories')">
    <template #actions>
      <LanguageTabs />
    </template>

    <ViewOnlyNotice />

    <UAlert
      v-if="postsStatus === 'error'"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="t('editor.posts.loadFailed')"
      :description="postsError?.message"
      :actions="[{ label: t('editor.common.retry'), icon: 'i-lucide-refresh-cw', color: 'neutral', variant: 'outline', onClick: () => { void retryPosts() } }]"
    />

    <div
      class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]"
    >
      <section
        class="min-w-0"
        aria-labelledby="category-tree-heading"
      >
        <div class="mb-3 flex flex-wrap items-center gap-2">
          <h2
            id="category-tree-heading"
            class="text-base font-semibold text-highlighted"
          >
            {{ t('editor.categories.tree') }}
          </h2>
          <!-- Text and icon, not a colour alone, say that the tree is not written yet. -->
          <UBadge
            v-if="dirty"
            color="warning"
            variant="subtle"
            icon="i-lucide-circle-dot"
            role="status"
          >
            {{ t('editor.categories.unsaved') }}
          </UBadge>

          <div class="ms-auto flex items-center gap-2">
            <UButton
              v-if="dirty"
              color="neutral"
              variant="ghost"
              size="sm"
              icon="i-lucide-undo-2"
              :disabled="saving"
              @click="reset"
            >
              {{ t('editor.categories.reset') }}
            </UButton>
            <UTooltip :text="saveHint">
              <span>
                <UButton
                  icon="i-lucide-save"
                  size="sm"
                  :loading="saving"
                  :disabled="Boolean(readOnlyHint) || !dirty"
                  @click="save"
                >
                  {{ t('editor.categories.save') }}
                </UButton>
              </span>
            </UTooltip>
          </div>
        </div>

        <p class="mb-3 text-muted">
          {{ t('editor.categories.treeHelp') }}
        </p>

        <p
          v-if="!rows.length"
          class="rounded-md border border-dashed border-default p-6 text-center text-muted"
        >
          {{ counting ? t('editor.posts.loading') : t('editor.categories.empty') }}
        </p>
        <ol
          v-else
          ref="list"
          class="grid gap-1"
          @drop="onDrop"
        >
          <li
            v-for="row in rows"
            :key="row.name"
            :data-category="termSlug(row.name)"
            draggable="true"
            class="relative flex items-center gap-2 rounded-md border border-default bg-default py-1.5 pe-2 ps-2"
            :class="{
              'opacity-50': dragName === row.name,
              'ring-2 ring-primary': dropTarget?.name === row.name && dropTarget.drop === 'inside'
            }"
            :style="{ marginInlineStart: `${row.depth * 1.5}rem` }"
            @dragstart="onDragStart(row.name, $event)"
            @dragend="onDragEnd"
            @dragover="onDragOver(row.name, $event)"
          >
            <!-- Where the dragged category would land next to this one. -->
            <span
              v-if="dropTarget?.name === row.name && dropTarget.drop !== 'inside'"
              class="pointer-events-none absolute inset-x-0 h-0.5 bg-primary"
              :class="dropTarget.drop === 'before' ? '-top-1' : '-bottom-1'"
              aria-hidden="true"
            />
            <UIcon
              name="i-lucide-grip-vertical"
              class="size-4 shrink-0 cursor-grab text-dimmed"
              aria-hidden="true"
            />
            <span class="min-w-0 flex-1">
              <span
                dir="auto"
                class="font-medium text-highlighted"
              >{{ row.name }}</span>
              <!-- The number of posts as a small badge; what it counts is in
                   the tooltip and in the text for screen readers. While the
                   posts load, the badge is there with a turning sign. -->
              <UTooltip
                v-if="counted || counting"
                :text="counted ? t('editor.categories.posts', { count: row.count }) : t('editor.posts.loading')"
              >
                <UBadge
                  color="neutral"
                  variant="subtle"
                  size="sm"
                  class="ms-2 min-w-6 justify-center rounded-full align-middle tabular-nums"
                >
                  <template v-if="counted">
                    <span aria-hidden="true">{{ row.count }}</span>
                    <span class="sr-only">{{ t('editor.categories.posts', { count: row.count }) }}</span>
                  </template>
                  <UIcon
                    v-else
                    name="i-lucide-loader-circle"
                    class="size-3 animate-spin"
                    aria-hidden="true"
                  />
                </UBadge>
              </UTooltip>
              <!-- The indentation is only visible: the same in words. -->
              <span class="sr-only">, {{ row.parent ? t('editor.categories.levelBelow', { level: row.depth + 1, parent: row.parent }) : t('editor.categories.levelTop') }}</span>
            </span>
            <span class="flex shrink-0 items-center">
              <UTooltip
                v-for="entry in SHIFTS"
                :key="entry.step"
                :text="t(`editor.categories.shift.${entry.step}`)"
              >
                <span>
                  <UButton
                    :icon="entry.icon"
                    color="neutral"
                    variant="ghost"
                    size="xs"
                    class="disabled:opacity-30"
                    :data-shift="entry.step"
                    :disabled="!canShiftCategory(row, entry.step)"
                    :aria-label="t(`editor.categories.shiftLabel.${entry.step}`, { name: row.name })"
                    @click="shift(row.name, entry.step)"
                  />
                </span>
              </UTooltip>
              <UTooltip :text="removeHint(row.name)">
                <span>
                  <UButton
                    icon="i-lucide-trash-2"
                    color="neutral"
                    variant="ghost"
                    size="xs"
                    class="disabled:opacity-30"
                    data-remove
                    :disabled="!removable(row.name)"
                    :aria-label="t('editor.categories.removeLabel', { name: row.name })"
                    @click="remove(row.name)"
                  />
                </span>
              </UTooltip>
            </span>
          </li>
        </ol>
      </section>

      <section
        class="min-w-0"
        aria-labelledby="category-new-heading"
      >
        <h2
          id="category-new-heading"
          class="mb-3 text-base font-semibold text-highlighted"
        >
          {{ t('editor.categories.new') }}
        </h2>
        <form
          class="grid gap-3"
          @submit.prevent="add"
        >
          <UFormField
            :label="t('editor.categories.name')"
            :help="t('editor.categories.newHelp')"
            :error="newNameTaken ? t('editor.categories.taken') : undefined"
          >
            <UInput
              v-model="newName"
              :dir="direction"
              data-category-name
              class="w-full"
            />
          </UFormField>
          <div>
            <UButton
              type="submit"
              icon="i-lucide-plus"
              color="neutral"
              variant="outline"
              :disabled="!canAdd"
            >
              {{ t('editor.categories.add') }}
            </UButton>
          </div>
        </form>
      </section>
    </div>
  </AdminPanel>
</template>
