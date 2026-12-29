<script setup lang="ts">
// Where someone is while the administration of a new blog is set up. Only
// shows it: the steps follow from what GitHub reports.
const props = defineProps<{
  step: SetupStep
  // With an App of one's own the sign-in is part of the last step.
  own: boolean
}>()

const { t } = useI18n()

const icons: Record<SetupStep, string> = {
  app: 'i-lucide-key-round',
  code: 'i-simple-icons-github',
  access: 'i-lucide-notebook-pen'
}
const items = computed(() => (['app', 'code', 'access'] as const)
  .filter(step => !props.own || step !== 'code')
  .map(step => ({ value: step, title: t(`editor.login.setup.steps.${step}`), icon: icons[step] })))
const position = computed(() => items.value.findIndex(({ value }) => value === props.step) + 1)
</script>

<template>
  <div>
    <!-- The stepper announces its steps in English only; that is hidden, and
         the line below says it in the language of the interface. -->
    <UStepper
      :model-value="step"
      :items="items"
      size="sm"
      disabled
      :ui="{ root: '[&>[aria-live]]:hidden', item: 'data-disabled:opacity-100', trigger: 'cursor-default' }"
    />
    <p
      class="sr-only"
      role="status"
    >
      {{ t('editor.login.setup.progress', { step: position, total: items.length }) }}
    </p>
  </div>
</template>
