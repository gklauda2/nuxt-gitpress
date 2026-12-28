<script setup lang="ts">
// What to click at GitHub, step by step, in a box nobody reads past.
defineProps<{ title: string, clicks: string[] }>()
</script>

<template>
  <UAlert
    color="neutral"
    variant="outline"
    :title="title"
    class="ring-2 ring-primary"
    :ui="{ title: 'text-base font-semibold', description: 'mt-4' }"
  >
    <template #description>
      <!-- The numbers come from the headings of the level. -->
      <ProseSteps
        level="2"
        class="space-y-5"
      >
        <h2
          v-for="click in clicks"
          :key="click"
          class="flex min-h-8 items-center text-sm font-medium text-default"
        >
          {{ click }}
        </h2>
      </ProseSteps>
    </template>
  </UAlert>
</template>
