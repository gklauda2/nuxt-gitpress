<script setup lang="ts">
import type { SplitterItem } from '@nuxt/ui'
import { useMediaQuery } from '@vueuse/core'
import type { DraftMerge } from '../composables/useDraftMerge'
import type { EditingLock } from '../composables/useEditingLock'
import type { PublishActions } from '../composables/usePublishActions'

// The screen on which a post or a page is edited: a header with the title
// and the buttons that save and publish, below it two columns (form and text on
// the left, preview on the right) that can be resized against each other.
const props = defineProps<{
  title: string
  dirty: boolean
  saving: boolean
  // Why Save is switched off, or what it does.
  saveHint: string
  saveDisabled: boolean
  publish: PublishActions
  // Somebody else may be editing the same.
  lock: EditingLock
  merge: DraftMerge
  // The list the post or page is in.
  list: string
}>()

// Other buttons take the place of the one that was pressed.
watch(() => props.publish.online, () => {
  if (!document.activeElement || document.activeElement === document.body) focusScreen()
}, { flush: 'post' })

const emit = defineEmits<{
  save: []
  publish: []
  unpublish: []
}>()

defineSlots<{
  // Further controls in the header, to the left of Save.
  actions?: () => unknown
  edit: () => unknown
  // `inert`: the column border is being dragged, the iframe must not catch the mouse.
  preview: (props: { inert: boolean }) => unknown
}>()

const { t } = useI18n()
// The title is that of the post or page and runs in the direction of its language.
const { direction } = useEditingLanguage()

// From this window width on both columns stand side by side and can be
// resized against each other; below it only one fits, with a switch above it.
const isWide = useMediaQuery('(min-width: 64rem)')
const pane = defineModel<'edit' | 'preview'>('pane', { default: 'edit' })

// Minimum width per column in pixels: on the left the form stays readable in
// two columns, on the right the phone preview (375 px plus padding) fits
// without being scaled down.
const COLUMN_MIN_WIDTH = 420
const columns: SplitterItem[] = [
  { slot: 'edit', sizeUnit: 'px', minSize: COLUMN_MIN_WIDTH },
  { slot: 'preview', sizeUnit: 'px', minSize: COLUMN_MIN_WIDTH }
]
const dragging = ref(false)

// The splitter measures itself while it is set up, and never again if it finds
// no width. A page that is still loading is not in the document yet, so the
// splitter waits until it is. Mended in reka-ui 2.13; this can go once Nuxt UI
// brings that version.
const inDocument = ref(false)
onMounted(() => {
  inDocument.value = true
})
</script>

<template>
  <AdminPanel
    :title="title"
    :title-direction="direction"
    flush
  >
    <template #title-trailing>
      <!-- Text, not a colour: the state is readable for everyone, and a
           screen reader hears it together with the heading. -->
      <span
        v-if="dirty"
        class="shrink-0 font-normal text-muted"
      >· {{ t('editor.post.unsaved') }}</span>
    </template>

    <template #actions>
      <slot name="actions" />
      <!-- As in WordPress: a draft is saved or published, what is online is
           updated or taken back. -->
      <template v-if="!publish.online">
        <UTooltip :text="saveHint">
          <span>
            <!-- Narrow headers only have room for the icon. -->
            <UButton
              icon="i-lucide-save"
              size="sm"
              color="neutral"
              variant="outline"
              :loading="saving"
              :disabled="saveDisabled || saving"
              @click="emit('save')"
            >
              <span class="sr-only xl:not-sr-only">{{ t('editor.publishing.saveDraft') }}</span>
            </UButton>
          </span>
        </UTooltip>
        <UTooltip :text="publish.publishHint">
          <span>
            <UButton
              icon="i-lucide-send"
              size="sm"
              :disabled="publish.publishDisabled || saving"
              @click="emit('publish')"
            >
              {{ t('editor.publishing.publish') }}
            </UButton>
          </span>
        </UTooltip>
      </template>
      <UFieldGroup
        v-else
        size="sm"
      >
        <UTooltip :text="saveHint">
          <span>
            <UButton
              icon="i-lucide-save"
              class="rounded-e-none"
              :loading="saving"
              :disabled="saveDisabled || saving"
              @click="emit('save')"
            >
              {{ t('editor.publishing.update') }}
            </UButton>
          </span>
        </UTooltip>
        <UDropdownMenu
          :items="[{ label: t('editor.publishing.toDraft'), icon: 'i-lucide-undo-2', disabled: saving || publish.unpublishDisabled, onSelect: () => emit('unpublish') }]"
          :content="{ align: 'end' }"
        >
          <UButton
            icon="i-lucide-chevron-down"
            :aria-label="t('editor.publishing.more')"
          />
        </UDropdownMenu>
      </UFieldGroup>
    </template>

    <template
      v-if="!isWide"
      #toolbar
    >
      <UDashboardToolbar>
        <UFieldGroup size="sm">
          <UButton
            color="neutral"
            :variant="pane === 'edit' ? 'solid' : 'outline'"
            :aria-pressed="pane === 'edit'"
            @click="pane = 'edit'"
          >
            {{ t('editor.common.edit') }}
          </UButton>
          <UButton
            color="neutral"
            :variant="pane === 'preview' ? 'solid' : 'outline'"
            :aria-pressed="pane === 'preview'"
            @click="pane = 'preview'"
          >
            {{ t('editor.common.preview') }}
          </UButton>
        </UFieldGroup>
      </UDashboardToolbar>
    </template>

    <EditingNotice
      :lock="lock"
      :asking="merge.open"
      :list="list"
    />
    <MergeModal :merge="merge" />

    <UAlert
      v-if="publish.notice"
      color="info"
      variant="subtle"
      icon="i-lucide-info"
      :title="publish.notice"
      class="shrink-0 rounded-none"
    />

    <USplitter
      v-if="isWide && inDocument"
      :items="columns"
      auto-save-id="blog-editor-columns"
      class="min-h-0 flex-1"
      :ui="{ panel: 'min-h-0', handle: 'border-x border-default bg-elevated hover:bg-accented data-[state=drag]:bg-accented' }"
      @dragging="(_index: number, active: boolean) => dragging = active"
    >
      <template #edit>
        <div
          class="flex min-h-0 min-w-0 flex-1"
          :class="{ 'opacity-60': lock.blocked }"
          :inert="lock.blocked"
        >
          <slot name="edit" />
        </div>
      </template>
      <template #preview>
        <slot
          name="preview"
          :inert="dragging"
        />
      </template>
    </USplitter>

    <div
      v-else-if="!isWide"
      class="flex min-h-0 flex-1"
    >
      <div
        v-show="pane === 'edit'"
        class="flex min-h-0 min-w-0 flex-1"
        :class="{ 'opacity-60': lock.blocked }"
        :inert="lock.blocked"
      >
        <slot name="edit" />
      </div>
      <div
        v-show="pane === 'preview'"
        class="flex min-h-0 min-w-0 flex-1"
      >
        <slot
          name="preview"
          :inert="false"
        />
      </div>
    </div>
  </AdminPanel>
</template>
