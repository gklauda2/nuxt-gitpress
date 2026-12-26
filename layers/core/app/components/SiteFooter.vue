<script setup lang="ts">
const settings = await useBlogSettings()
const { blog } = useAppConfig()
</script>

<template>
  <UFooter :ui="blog.ui.footer">
    <template #left>
      {{ settings.footer ?? settings.title }}
    </template>
  </UFooter>
</template>
