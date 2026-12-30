<script setup lang="ts">
import type { Versions } from '../composables/useVersions'

// Below the details of a post or page: its earlier versions, the newest
// first. A click opens one next to the editor, in place of the preview.
defineProps<{
  versions: Versions
}>()

const emit = defineEmits<{
  // The version with this id is to be opened.
  show: [id: string]
}>()

const { t } = useI18n()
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
      <div class="px-4 pb-4">
        <p
          v-if="!versions.available"
          class="text-sm text-muted"
        >
          {{ t('editor.versions.unavailable') }}
        </p>

        <div
          v-else-if="versions.status === 'loading' || versions.status === 'idle'"
          role="status"
        >
          <span class="sr-only">{{ t('editor.common.loading') }}</span>
          <div
            v-for="row in 3"
            :key="row"
            class="flex h-13 flex-col justify-center gap-2 px-2.5"
            aria-hidden="true"
          >
            <USkeleton class="h-3.5 w-36 motion-reduce:animate-none" />
            <USkeleton class="h-3 w-56 motion-reduce:animate-none" />
          </div>
        </div>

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
          <div class="max-h-80 overflow-y-auto">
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
            <p
              v-if="versions.moreFailed"
              role="alert"
              class="px-2.5 pt-2 text-sm"
            >
              {{ t('editor.versions.failed') }}
            </p>
            <UButton
              v-if="versions.more"
              size="xs"
              color="neutral"
              variant="outline"
              class="mx-2.5 my-2"
              :loading="versions.loadingMore"
              @click="versions.loadMore()"
            >
              {{ t('editor.versions.older') }}
            </UButton>
          </div>
        </template>
      </div>
    </template>
  </UCollapsible>
</template>
