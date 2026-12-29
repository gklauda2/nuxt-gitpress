<script setup lang="ts">
// The way to the import of an old blog, which has a page of its own.
const { t } = useI18n()
</script>

<template>
  <section
    class="mt-8 grid max-w-3xl gap-3 border-t border-default pt-8"
    aria-labelledby="settings-import"
  >
    <h2
      id="settings-import"
      class="text-base font-semibold text-highlighted"
    >
      {{ t('editor.import.title') }}
    </h2>
    <p class="text-muted">
      {{ t('editor.import.help') }}
    </p>
    <div>
      <UButton
        icon="i-lucide-import"
        color="neutral"
        variant="outline"
        to="/import"
      >
        {{ t('editor.import.button') }}
      </UButton>
    </div>
  </section>
</template>
