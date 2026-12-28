<script setup lang="ts">
// The repository of a new blog can be read by everyone, and with it every
// draft. The setup goes on once it is private.
const props = defineProps<{
  // `owner/name`
  repository: string
  pending?: boolean
}>()

const emit = defineEmits<{ again: [] }>()

const { t } = useI18n()
const github = useRuntimeConfig().public.editor.githubURL
// The words to look for, so that the browser scrolls to them.
const address = computed(() => `${github}/${props.repository}/settings#:~:text=Change%20repository%20visibility`)
</script>

<template>
  <div class="space-y-4">
    <UAlert
      color="warning"
      variant="subtle"
      icon="i-lucide-eye"
      :title="t('editor.login.setup.private.title')"
      :description="t('editor.login.setup.private.why')"
    />
    <p>{{ t('editor.login.setup.private.how') }}</p>
    <UButton
      icon="i-simple-icons-github"
      color="neutral"
      size="lg"
      block
      :to="address"
      target="_blank"
    >
      {{ t('editor.login.setup.private.open') }}
    </UButton>
    <UButton
      color="neutral"
      variant="outline"
      size="lg"
      block
      :loading="pending"
      @click="emit('again')"
    >
      {{ t('editor.login.setup.private.done') }}
    </UButton>
  </div>
</template>
