<script setup lang="ts">
import type { MergeChoice } from '../../shared/utils/mergeDrafts'
import type { DraftMerge } from '../composables/useDraftMerge'

// The places of a post or page that two people changed at the same time: what
// each of them made of it, and the decision what is to stay.
const props = defineProps<{
  merge: DraftMerge
}>()

const { t } = useI18n()
const { direction } = useEditingLanguage()
const labels = useFieldLabels()

// Kept while the window closes.
const places = shallowRef(props.merge.conflicts)
const choices = ref<Array<MergeChoice | undefined>>([])
watch(() => props.merge.conflicts, (conflicts) => {
  if (!conflicts.length) return
  places.value = conflicts
  choices.value = conflicts.map(() => undefined)
}, { immediate: true })

const ready = computed(() => choices.value.every(Boolean))
const sides = ['mine', 'theirs'] as const
const names = computed(() => props.merge.ofCopy
  ? { mine: t('editor.merge.copy'), theirs: t('editor.merge.screen') }
  : { mine: t('editor.merge.mine'), theirs: t('editor.merge.theirs') })

function items(both: boolean) {
  return [
    { label: names.value.mine, value: 'mine' },
    { label: names.value.theirs, value: 'theirs' },
    ...(both ? [{ label: t('editor.merge.both'), value: 'both' }] : [])
  ]
}

function apply() {
  if (ready.value) props.merge.apply(choices.value as MergeChoice[])
}
</script>

<template>
  <!-- A decision, not a notice: a click beside it does not close it. -->
  <UModal
    :open="merge.open"
    :title="t('editor.merge.title')"
    :description="t(merge.ofCopy ? 'editor.merge.copyHint' : 'editor.merge.hint')"
    :dismissible="false"
    :close="false"
    scrollable
    :ui="{ content: 'max-w-4xl', footer: 'justify-end' }"
  >
    <template #body>
      <div class="grid gap-6">
        <section
          v-for="(place, index) in places"
          :key="index"
          :aria-labelledby="`merge-place-${index}`"
          class="grid gap-3"
        >
          <h3
            :id="`merge-place-${index}`"
            class="text-sm font-semibold"
          >
            {{ place.field === 'markdown' ? t('editor.post.text.label') : labels[place.field] ?? place.field }}
            <span class="font-normal text-muted tabular-nums">{{ index + 1 }}/{{ places.length }}</span>
          </h3>
          <div class="grid gap-3 sm:grid-cols-2">
            <div
              v-for="side in sides"
              :key="side"
              class="min-w-0 rounded-md border p-3 text-sm"
              :class="choices[index] === side || choices[index] === 'both' ? 'border-primary' : 'border-default'"
            >
              <p class="mb-1 text-muted">
                {{ names[side] }}
              </p>
              <!-- The keyboard has to reach a long passage to scroll it. -->
              <div
                :dir="direction"
                tabindex="0"
                role="group"
                :aria-label="names[side]"
                class="relative max-h-64 overflow-y-auto wrap-anywhere whitespace-pre-wrap"
              >
                <VersionText :parts="compareWords(place.base, place[side])" />
              </div>
            </div>
          </div>
          <URadioGroup
            v-model="choices[index]"
            :items="items(place.both)"
            :legend="t('editor.merge.keep')"
            orientation="horizontal"
          />
        </section>
      </div>
    </template>
    <template #footer>
      <UButton
        color="neutral"
        variant="outline"
        @click="merge.cancel()"
      >
        {{ t('editor.common.cancel') }}
      </UButton>
      <UTooltip
        :text="t('editor.merge.open')"
        :disabled="ready"
      >
        <span>
          <UButton
            icon="i-lucide-git-merge"
            :disabled="!ready"
            @click="apply"
          >
            {{ t('editor.merge.apply') }}
          </UButton>
        </span>
      </UTooltip>
    </template>
  </UModal>
</template>
