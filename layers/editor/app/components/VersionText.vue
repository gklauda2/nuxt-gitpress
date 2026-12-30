<script setup lang="ts">
import type { DiffPart } from '../../shared/utils/textDiff'

// A text with what went and what came. Struck through and underlined as well
// as coloured, because colour alone does not reach everyone; and named for
// screen readers, which pass over both kinds of mark.
defineProps<{
  parts: DiffPart[]
}>()

const { t } = useI18n()
</script>

<template>
  <template
    v-for="(part, index) in parts"
    :key="index"
  >
    <del
      v-if="part.kind === 'removed'"
      class="rounded-xs bg-red-100 text-red-900 line-through decoration-1 dark:bg-red-950 dark:text-red-200"
    ><span class="sr-only">{{ t('editor.versions.removed') }}: </span>{{ part.text }}</del>
    <ins
      v-else-if="part.kind === 'added'"
      class="rounded-xs [del+&]:ms-0.5 bg-green-100 text-green-900 underline decoration-1 underline-offset-2 dark:bg-green-950 dark:text-green-200"
    ><span class="sr-only">{{ t('editor.versions.added') }}: </span>{{ part.text }}</ins>
    <span v-else>{{ part.text }}</span>
  </template>
</template>
