<script setup lang="ts">
// The name of a field inside its cell, for the narrow screen where the table
// has no head (utils/stackedTable.ts).
defineProps<{
  label: string
}>()
</script>

<template>
  <span class="me-2 font-medium text-default md:hidden">{{ label }}</span>
</template>
