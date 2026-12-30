<script setup lang="ts">
// The text of a post, a page or a sidebar box: visually or as Markdown
// source. The two views share the same text.
const model = defineModel<string>({ required: true })

defineProps<{
  // Posts have an excerpt marker (the scissors); pages and boxes do not.
  excerptMarker?: boolean
}>()

const { t } = useI18n()
const { direction, textLanguage } = useEditingLanguage()

const mode = ref<'visual' | 'source'>('visual')

// The visual editor cannot hold everything a text may contain, and what it
// cannot hold would be deleted with the first change. It then steps aside.
const unsuited = ref(false)
function stepAside() {
  unsuited.value = true
  mode.value = 'source'
}
function show(next: 'visual' | 'source') {
  if (next === 'visual') unsuited.value = false
  mode.value = next
}

// A text that comes from elsewhere (an earlier version, the copy kept in the
// browser) goes through the same check: it gets a new editor.
let written = model.value
const round = ref(0)
watch(model, (text) => {
  if (text !== written) {
    unsuited.value = false
    round.value++
  }
  written = text
}, { flush: 'sync' })
const ownText = computed({
  get: () => model.value,
  set: (text) => {
    written = text
    model.value = text
  }
})
</script>

<template>
  <div
    role="group"
    :aria-label="t('editor.post.text.label')"
  >
    <div class="flex items-center gap-2 border-b border-default px-4 py-2">
      <span
        class="text-muted"
        aria-hidden="true"
      >{{ t('editor.post.text.label') }}</span>
      <UFieldGroup size="xs">
        <UButton
          color="neutral"
          :variant="mode === 'visual' ? 'solid' : 'outline'"
          icon="i-lucide-pilcrow"
          :aria-pressed="mode === 'visual'"
          @click="show('visual')"
        >
          {{ t('editor.post.text.visual') }}
        </UButton>
        <UButton
          color="neutral"
          :variant="mode === 'source' ? 'solid' : 'outline'"
          icon="i-lucide-code"
          :aria-pressed="mode === 'source'"
          @click="show('source')"
        >
          {{ t('editor.post.text.source') }}
        </UButton>
      </UFieldGroup>
    </div>

    <UAlert
      v-if="unsuited"
      role="status"
      color="warning"
      variant="subtle"
      icon="i-lucide-shield-alert"
      :title="t('editor.post.text.unsuited')"
      :description="t('editor.post.text.unsuitedHint')"
      class="rounded-none"
    />

    <!-- On switching, the visual editor is rebuilt and reads the text in afresh. -->
    <BlogEditor
      v-if="mode === 'visual'"
      :key="round"
      v-model="ownText"
      :excerpt-marker="excerptMarker"
      @unsuited="stepAside"
    />
    <UTextarea
      v-else
      v-model="ownText"
      autoresize
      :rows="20"
      variant="none"
      spellcheck="false"
      :dir="direction"
      :lang="textLanguage"
      :aria-label="t('editor.post.text.sourceLabel')"
      class="w-full"
      :ui="{ base: 'px-4 py-3 font-mono text-[13px] leading-relaxed' }"
    />
  </div>
</template>
