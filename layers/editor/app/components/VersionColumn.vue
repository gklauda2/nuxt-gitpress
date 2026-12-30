<script setup lang="ts">
import type { Versions } from '../composables/useVersions'

// Right column of the editor while an earlier version is open: what that
// version changed, or how it looked, and the way back to it.
const props = defineProps<{
  versions: Versions
  kind: 'post' | 'page'
  // While the column border is being dragged, the iframe must not catch the mouse.
  inert?: boolean
}>()

const emit = defineEmits<{
  close: []
  restore: []
}>()

const { t } = useI18n()
const { direction } = useEditingLanguage()

const view = ref<'changes' | 'preview'>('changes')
const version = computed(() => props.versions.open)

const fields = computed(() => version.value ? changedFields(version.value.before, version.value.draft) : [])
const blocks = computed(() => version.value ? compareTexts(version.value.before?.markdown ?? '', version.value.draft.markdown) : [])
const unchanged = computed(() => !fields.value.length && !blocks.value.some(block => block.changed))

const labels = computed<Record<string, string>>(() => ({
  title: t('editor.post.fields.title'),
  description: t('editor.post.fields.description'),
  date: t('editor.post.fields.date'),
  slug: t('editor.post.fields.slug'),
  addressSlug: t('editor.post.fields.slug'),
  categories: t('editor.post.fields.categories'),
  tags: t('editor.post.fields.tags'),
  image: t('editor.post.fields.image'),
  featuredImage: t('editor.post.fields.featuredImage'),
  isDraft: t('editor.post.fields.draft'),
  featured: t('editor.versions.featured'),
  pinned: t('editor.versions.pinned')
}))

const subject = computed(() => {
  if (!version.value) return undefined
  return props.kind === 'post'
    ? { kind: 'post' as const, draft: version.value.draft as PostDraft }
    : { kind: 'page' as const, draft: version.value.draft as PageDraft }
})

</script>

<template>
  <section
    class="flex min-h-0 min-w-0 flex-1 flex-col bg-default"
    :aria-label="t('editor.versions.section')"
  >
    <div class="flex flex-wrap items-center gap-2 border-b border-default px-3 py-2">
      <!-- At either end they stay where they are: a button switched off would
           lose the focus. -->
      <UFieldGroup size="xs">
        <UTooltip :text="t('editor.versions.previous')">
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-chevron-left"
            :ui="{ leadingIcon: 'rtl:-scale-x-100' }"
            :aria-label="t('editor.versions.previous')"
            :aria-disabled="!versions.hasOlder"
            @click="versions.step(1)"
          />
        </UTooltip>
        <UTooltip :text="t('editor.versions.next')">
          <UButton
            color="neutral"
            variant="outline"
            icon="i-lucide-chevron-right"
            :ui="{ leadingIcon: 'rtl:-scale-x-100' }"
            :aria-label="t('editor.versions.next')"
            :aria-disabled="!versions.hasNewer"
            @click="versions.step(-1)"
          />
        </UTooltip>
      </UFieldGroup>

      <h2
        id="version-heading"
        tabindex="-1"
        aria-live="polite"
        class="min-w-0 text-sm font-semibold tabular-nums outline-none"
      >
        {{ versions.selectedEntry ? t('editor.versions.heading', { date: versions.dateOf(versions.selectedEntry) }) : t('editor.common.loading') }}
      </h2>

      <div class="ms-auto flex flex-wrap items-center gap-2">
        <UFieldGroup size="xs">
          <UButton
            color="neutral"
            :variant="view === 'changes' ? 'solid' : 'outline'"
            :aria-pressed="view === 'changes'"
            @click="view = 'changes'"
          >
            {{ t('editor.versions.changes') }}
          </UButton>
          <UButton
            color="neutral"
            :variant="view === 'preview' ? 'solid' : 'outline'"
            :aria-pressed="view === 'preview'"
            @click="view = 'preview'"
          >
            {{ t('editor.common.preview') }}
          </UButton>
        </UFieldGroup>
        <UTooltip :text="version && versions.same ? t('editor.versions.same') : t('editor.versions.restoreHint')">
          <span>
            <UButton
              size="xs"
              icon="i-lucide-history"
              :disabled="!version || versions.same || versions.opening || versions.openFailed"
              @click="emit('restore')"
            >
              {{ t('editor.post.restore.restore') }}
            </UButton>
          </span>
        </UTooltip>
        <UTooltip :text="t('editor.versions.close')">
          <UButton
            size="xs"
            color="neutral"
            variant="ghost"
            icon="i-lucide-x"
            :aria-label="t('editor.versions.close')"
            @click="emit('close')"
          />
        </UTooltip>
      </div>
    </div>

    <p
      v-if="versions.openFailed"
      role="alert"
      class="flex flex-wrap items-center gap-3 p-4 text-sm"
    >
      {{ t('editor.versions.failed') }}
      <UButton
        size="xs"
        color="neutral"
        variant="outline"
        @click="versions.selected && versions.show(versions.selected)"
      >
        {{ t('editor.common.retry') }}
      </UButton>
    </p>

    <div
      v-else-if="!version"
      class="space-y-3 p-4"
      aria-hidden="true"
    >
      <USkeleton
        v-for="width in ['w-2/3', 'w-full', 'w-5/6', 'w-full', 'w-1/2']"
        :key="width"
        class="h-4 motion-reduce:animate-none"
        :class="width"
      />
    </div>

    <PreviewColumn
      v-else-if="view === 'preview' && subject"
      :subject="subject"
      :inert="inert"
    />

    <!-- A comparison is read in the direction of the text. It can be long, so
         that the keyboard has to reach it to scroll. `relative` keeps the words for screen readers in
         here. -->
    <div
      v-else
      tabindex="0"
      role="region"
      :aria-label="t('editor.versions.changes')"
      class="relative min-h-0 flex-1 overflow-y-auto p-4 text-sm leading-relaxed"
      :class="{ 'opacity-60': versions.opening }"
    >
      <p
        v-if="!version.before"
        class="mb-4 text-muted"
      >
        {{ t('editor.versions.first') }}
      </p>
      <p
        v-else-if="unchanged"
        class="mb-4 text-muted"
      >
        {{ t('editor.versions.noChanges') }}
      </p>

      <dl
        v-if="fields.length"
        class="mb-4 grid gap-3 border-b border-default pb-4"
      >
        <div
          v-for="change in fields"
          :key="change.field"
        >
          <dt class="text-muted">
            {{ labels[change.field] ?? change.field }}
          </dt>
          <dd :dir="direction">
            <VersionText :parts="compareWords(change.before, change.after)" />
          </dd>
        </div>
      </dl>

      <div
        :dir="direction"
        class="wrap-anywhere whitespace-pre-wrap"
      >
        <template
          v-for="(block, index) in blocks"
          :key="`${version.entry.id}-${index}`"
        >
          <VersionText
            v-if="block.changed"
            :parts="block.parts"
          />
          <VersionUnchanged
            v-else
            :text="block.parts[0]?.text ?? ''"
            :starts="index === 0"
            :ends="index === blocks.length - 1"
          />
        </template>
      </div>
    </div>
  </section>
</template>
