<script setup lang="ts">
// Grey rows where versions are about to appear, as high as the real ones.
const { t } = useI18n()
</script>

<template>
  <div role="status">
    <span class="sr-only">{{ t('editor.common.loading') }}</span>
    <div
      v-for="row in 3"
      :key="row"
      class="flex h-13 flex-col justify-center gap-2 px-2.5"
      aria-hidden="true"
    >
      <USkeleton class="h-3.5 w-36 motion-reduce:animate-none" />
      <USkeleton class="h-3 w-56 max-w-full motion-reduce:animate-none" />
    </div>
  </div>
</template>
