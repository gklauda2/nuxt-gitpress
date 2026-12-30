<script setup lang="ts">
import type { ThemeProblem, ThemeProblemKind } from '../../../../theme-format.mjs'

// What the check has found in a theme: in the language of the user what kind of
// thing it is, and folded away the exact words, which are meant for the AI.
const props = defineProps<{
  problems: ThemeProblem[]
}>()

const { t } = useI18n()
const kinds = computed(() => {
  const counts = new Map<ThemeProblemKind, number>()
  for (const { kind } of props.problems) counts.set(kind, (counts.get(kind) ?? 0) + 1)
  return [...counts]
})
</script>

<template>
  <div class="grid gap-2 text-sm">
    <ul class="list-disc space-y-1 ps-5">
      <li
        v-for="[kind, count] in kinds"
        :key="kind"
      >
        {{ t(`editor.newTheme.problems.${kind}`) }}<template v-if="count > 1">
          ({{ count }})
        </template>
      </li>
    </ul>
    <details>
      <summary class="cursor-pointer text-muted">
        {{ t('editor.newTheme.problems.details') }}
      </summary>
      <ul
        lang="en"
        dir="ltr"
        class="mt-2 list-disc space-y-1 ps-5 text-start font-mono text-xs text-muted [overflow-wrap:anywhere]"
      >
        <li
          v-for="(problem, index) in problems"
          :key="index"
        >
          {{ problem.text }}
        </li>
      </ul>
    </details>
  </div>
</template>
