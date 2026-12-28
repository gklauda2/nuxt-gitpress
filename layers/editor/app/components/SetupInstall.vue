<script setup lang="ts">
// The second and last step with an App of one's own: it is given the
// repository of the blog. GitHub then goes on to the sign-in by itself and
// leads back into the administration.
defineProps<{ install: string }>()

const emit = defineEmits<{ signIn: [] }>()

const { t } = useI18n()
const { pending, problem, startOver } = useStartOver()
</script>

<template>
  <div class="space-y-4">
    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :description="problem"
    />
    <p>{{ t('editor.login.setup.install') }}</p>
    <SetupClicks
      :title="t('editor.login.setup.installClicks')"
      :clicks="[t('editor.login.setup.installOnly'), t('editor.login.setup.installPick'), t('editor.login.setup.installPress'), t('editor.login.setup.installSign')]"
    />
    <!-- In this window: GitHub leads back to it. -->
    <UButton
      icon="i-simple-icons-github"
      color="neutral"
      size="lg"
      block
      :to="install"
      external
    >
      {{ t('editor.login.setup.openInstall') }}
    </UButton>
    <UButton
      color="neutral"
      variant="outline"
      size="lg"
      block
      @click="emit('signIn')"
    >
      {{ t('editor.login.setup.installed') }}
    </UButton>
    <UButton
      color="neutral"
      variant="link"
      class="px-0"
      :loading="pending"
      @click="startOver"
    >
      {{ t('editor.login.setup.startOver') }}
    </UButton>
  </div>
</template>
