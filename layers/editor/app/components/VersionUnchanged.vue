<script setup lang="ts">
// A passage both versions share. Of a long one only the lines next to a change
// are on show, so that the changes of a long text can be found; the rest
// unfolds at a click.
const props = defineProps<{
  text: string
  // The passage begins or ends the whole text: no change on that side.
  starts: boolean
  ends: boolean
}>()

const { t } = useI18n()

// Lines kept next to a change, blank ones included.
const CONTEXT = 3
// Fewer hidden lines than this are not worth a button.
const WORTH_FOLDING = 6

const unfolded = ref(false)
const start = ref<HTMLElement>()
const pieces = computed(() => {
  const lines = props.text.split(/(?<=\n)/)
  const head = props.starts ? 0 : CONTEXT
  const tail = props.ends ? 0 : CONTEXT
  if (unfolded.value || lines.length - head - tail < WORTH_FOLDING) return { before: props.text, after: '', folded: false }
  return { before: lines.slice(0, head).join(''), after: lines.slice(lines.length - tail).join(''), folded: true }
})

// The button is gone after the click: the focus goes to what it brought.
async function unfold() {
  unfolded.value = true
  await nextTick()
  start.value?.focus({ preventScroll: true })
}
</script>

<template>
  <span
    ref="start"
    tabindex="-1"
    class="text-muted outline-none"
  >{{ pieces.before }}</span>
  <span
    v-if="pieces.folded"
    class="my-2 block whitespace-normal"
  >
    <UButton
      size="xs"
      color="neutral"
      variant="soft"
      icon="i-lucide-unfold-vertical"
      @click="unfold"
    >
      {{ t('editor.versions.unchanged') }}
    </UButton>
  </span>
  <span
    v-if="pieces.after"
    class="text-muted"
  >{{ pieces.after }}</span>
</template>
