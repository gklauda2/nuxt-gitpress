<script setup lang="ts">
// How far the build is, small at the edge: what the dialog of
// `PublishStatus.vue` turns into for someone who goes on working. A click
// opens the dialog again. Not a toast: those are read aloud again with every
// change, and this one counts the seconds.
import { useElementSize } from '@vueuse/core'

defineProps<{
  state: 'building' | 'ready' | 'failed'
  title: string
  // The running time
  detail?: string
}>()
defineEmits<{ open: [], close: [] }>()

const { t } = useI18n()

const root = useTemplateRef('root')
const main = useTemplateRef('main')
defineExpose({
  focus: () => main.value?.focus(),
  inUse: () => !!root.value?.matches(':hover, :focus-within')
})

// The notices stand above it, however many lines it has (editor.css).
const { height } = useElementSize(root, undefined, { box: 'border-box' })
const page = document.documentElement.style
watch(height, value => page.setProperty('--publish-progress', `${value}px`))
onBeforeUnmount(() => page.removeProperty('--publish-progress'))

const LOOKS = {
  building: { icon: 'i-lucide-loader-circle', class: 'animate-spin text-primary motion-reduce:animate-none' },
  ready: { icon: 'i-lucide-circle-check', class: 'text-success' },
  failed: { icon: 'i-lucide-triangle-alert', class: 'text-error' }
}
</script>

<template>
  <section
    ref="root"
    :aria-label="title"
    class="publish-progress fixed end-4 bottom-4 z-40 flex max-w-[calc(100vw-2rem)] items-center gap-1 rounded-lg bg-default p-1.5 shadow-lg ring ring-default"
  >
    <button
      ref="main"
      type="button"
      class="flex min-w-0 items-center gap-3 rounded-md px-2 py-1 text-start hover:bg-elevated focus-visible:outline-2 focus-visible:outline-primary"
      @click="$emit('open')"
    >
      <UIcon
        :name="LOOKS[state].icon"
        class="size-5 shrink-0"
        :class="LOOKS[state].class"
      />
      <span class="min-w-0">
        <span class="block font-medium text-highlighted">{{ title }}</span>
        <span
          v-if="detail"
          class="block text-xs text-muted tabular-nums"
        >{{ detail }}</span>
      </span>
      <span class="sr-only">{{ t('editor.publish.show') }}</span>
    </button>
    <slot />
    <UButton
      icon="i-lucide-x"
      color="neutral"
      variant="ghost"
      size="sm"
      :aria-label="t('editor.publish.close')"
      @click="$emit('close')"
    />
  </section>
</template>
