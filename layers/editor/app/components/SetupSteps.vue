<script setup lang="ts">
// Where someone is while the administration of a new blog is set up. Only
// shows it: the steps follow from what GitHub reports.
const props = defineProps<{
  step: SetupStep
  // An App of one's own takes a step more than the shared one.
  own: boolean
}>()

const { t } = useI18n()

const icons: Record<SetupStep, string> = {
  app: 'i-lucide-key-round',
  switch: 'i-lucide-square-check',
  code: 'i-simple-icons-github',
  access: 'i-lucide-notebook-pen'
}
const items = computed(() => (['app', 'switch', 'code', 'access'] as const)
  .filter(step => props.own || step !== 'switch')
  .map(step => ({ value: step, title: t(`editor.login.setup.steps.${step}`), icon: icons[step] })))
</script>

<template>
  <UStepper
    :model-value="step"
    :items="items"
    size="sm"
    disabled
    :ui="{ item: 'data-disabled:opacity-100', trigger: 'cursor-default' }"
  />
</template>
