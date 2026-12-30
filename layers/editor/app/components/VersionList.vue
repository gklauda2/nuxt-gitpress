<script setup lang="ts">
import { useInfiniteScroll } from '@vueuse/core'
import type { Versions } from '../composables/useVersions'

// Below the details of a post or page: its earlier versions, the newest
// first. A click opens one next to the editor, in place of the preview.
const props = defineProps<{
  versions: Versions
}>()

const emit = defineEmits<{
  // The version with this id is to be opened.
  show: [id: string]
}>()

const { t } = useI18n()

// The list scrolls within itself and fetches further versions well before its
// end is reached, so that somebody going through it by keyboard does not leave
// it at the last one; also at once if the first ones do not fill it. After a
// failure it waits for the button.
const list = ref<HTMLElement>()
useInfiniteScroll(list, async () => {
  await props.versions.loadMore()
}, { distance: 320, canLoadMore: () => props.versions.more && !props.versions.moreFailed })

// The button is gone once it has worked: the focus goes back to where the list
// ended until then.
async function retry() {
  const last = props.versions.entries.at(-1)
  if (!await props.versions.loadMore()) return
  await nextTick()
  if (last && document.activeElement === document.body) document.getElementById(`version-${last.id}`)?.focus()
}
</script>

<template>
  <UCollapsible
    :open="versions.unfolded"
    class="border-b border-default"
    @update:open="versions.unfolded = $event"
  >
    <UButton
      id="versions-toggle"
      color="neutral"
      variant="ghost"
      trailing-icon="i-lucide-chevron-down"
      block
      class="justify-between rounded-none px-4 py-2.5 font-semibold"
    >
      {{ t('editor.versions.section') }}
    </UButton>

    <template #content>
      <div class="relative px-4 pb-4">
        <p
          class="sr-only"
          role="status"
        >
          {{ versions.loadingMore ? t('editor.common.loading') : '' }}
        </p>
        <p
          v-if="!versions.available"
          class="text-sm text-muted"
        >
          {{ t('editor.versions.unavailable') }}
        </p>

        <VersionRowsLoading v-else-if="versions.status === 'loading' || versions.status === 'idle'" />

        <div
          v-else-if="versions.status === 'failed'"
          role="alert"
          class="flex flex-wrap items-center gap-3 text-sm"
        >
          {{ t('editor.versions.failed') }}
          <UButton
            size="xs"
            color="neutral"
            variant="outline"
            @click="versions.load()"
          >
            {{ t('editor.common.retry') }}
          </UButton>
        </div>

        <template v-else>
          <p
            v-if="!versions.entries.length"
            class="text-sm text-muted"
          >
            {{ t('editor.versions.none') }}
          </p>
          <!-- High enough for six and a half entries: the one cut off says that
               the list goes on. -->
          <div
            ref="list"
            class="max-h-84 overflow-y-auto"
          >
            <ul>
              <li
                v-for="(entry, index) in versions.entries"
                :key="entry.id"
              >
                <button
                  :id="`version-${entry.id}`"
                  type="button"
                  class="w-full rounded-md px-2.5 py-1.5 text-start hover:bg-elevated focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
                  :class="{ 'bg-elevated': versions.selected === entry.id }"
                  :aria-pressed="versions.selected === entry.id"
                  @click="emit('show', entry.id)"
                >
                  <span class="flex items-center gap-2 text-sm font-medium tabular-nums">
                    {{ versions.dateOf(entry) }}
                    <UBadge
                      v-if="index === 0"
                      size="sm"
                      color="neutral"
                      variant="subtle"
                    >
                      {{ t('editor.versions.current') }}
                    </UBadge>
                  </span>
                  <span
                    dir="auto"
                    class="block truncate text-start text-sm text-muted"
                    :title="entry.message"
                  >{{ entry.message }}</span>
                </button>
              </li>
            </ul>
            <div
              v-if="versions.moreFailed"
              role="alert"
              class="flex flex-wrap items-center gap-3 px-2.5 py-2 text-sm"
            >
              {{ t('editor.versions.failed') }}
              <UButton
                size="xs"
                color="neutral"
                variant="outline"
                icon="i-lucide-rotate-cw"
                :ui="{ leadingIcon: versions.loadingMore ? 'motion-safe:animate-spin' : '' }"
                @click="retry"
              >
                {{ t('editor.common.retry') }}
              </UButton>
            </div>
            <VersionRowsLoading
              v-else-if="versions.more"
              aria-hidden="true"
            />
          </div>
        </template>
      </div>
    </template>
  </UCollapsible>
</template>
