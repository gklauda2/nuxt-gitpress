<script setup lang="ts">
// What to look for at GitHub, whose pages are in English for everyone. Drawn,
// so that it can be read at every size. The heading keeps anybody from
// clicking here instead of there.
defineProps<{ description: string }>()

const { t } = useI18n()
</script>

<template>
  <figure class="rounded-lg border border-dashed border-accented bg-elevated/50 p-4">
    <figcaption class="mb-3 flex items-center gap-2 text-sm text-muted">
      <UIcon
        name="i-lucide-image"
        class="shrink-0"
      />
      {{ t('editor.login.setup.looksLike') }}
    </figcaption>
    <div
      role="img"
      :aria-label="description"
      class="pointer-events-none space-y-4 text-sm select-none"
      lang="en"
    >
      <slot />
    </div>
  </figure>
</template>
