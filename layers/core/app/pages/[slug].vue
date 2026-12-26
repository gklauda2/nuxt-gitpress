<script setup lang="ts">
const route = useRoute()
</script>

<template>
  <PageEntry :slug="String(route.params.slug)" />
</template>
