<script setup lang="ts">
// Says once per screen why the writing actions are switched off. The buttons
// themselves explain it in a tooltip, but a disabled button cannot be reached
// with the keyboard.
const { t } = useI18n()
const { configured, demo } = useEditorSession()
</script>

<template>
  <UAlert
    v-if="!configured"
    :color="demo ? 'info' : 'warning'"
    variant="subtle"
    :icon="demo ? 'i-lucide-flask-conical' : 'i-lucide-eye'"
    :title="demo ? t('editor.demo.title') : t('editor.account.readOnly')"
    :description="demo ? t('editor.demo.hint') : t('editor.account.readOnlyHint')"
    class="shrink-0"
  />
</template>
