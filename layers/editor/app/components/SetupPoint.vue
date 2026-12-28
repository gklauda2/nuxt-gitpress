<script setup lang="ts">
// One line about a choice: what it brings, or what it costs.
defineProps<{ good?: boolean }>()

const { t } = useI18n()
</script>

<template>
  <li class="flex gap-2">
    <UIcon
      :name="good ? 'i-lucide-plus' : 'i-lucide-minus'"
      class="mt-0.5 size-4 shrink-0"
      :class="good ? 'text-success' : 'text-error'"
    />
    <span>
      <span class="sr-only">{{ good ? t('editor.login.setup.brings') : t('editor.login.setup.costs') }}: </span>
      <slot />
    </span>
  </li>
</template>
