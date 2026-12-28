<script setup lang="ts">
import { useEventListener } from '@vueuse/core'

// The first screen of a new blog: which GitHub App its administration signs
// in through. One of its own is made by GitHub from a form that is sent there
// filled in; the shared one, if there is one, needs nothing.
defineProps<{ shared: boolean }>()

const { t } = useI18n()
const pending = ref<'own' | 'shared'>()
const problem = ref<string>()
// The shared App is for people who know whoever runs it, and says so first.
const trusting = ref(false)
const form = useTemplateRef<HTMLFormElement>('form')
const address = ref('')
const manifest = ref('')

async function choose(which: 'own' | 'shared') {
  pending.value = which
  problem.value = undefined
  try {
    const answer = await $fetch('/api/sign-in/app', { method: 'POST', body: { shared: which === 'shared' } })
    if (!answer.address) {
      reloadNuxtApp({ force: true })
      return
    }
    const suffix = Array.from(crypto.getRandomValues(new Uint8Array(2)), byte => byte.toString(16).padStart(2, '0')).join('')
    manifest.value = JSON.stringify(appManifest(window.location.origin, useRuntimeConfig().app.baseURL, suffix))
    address.value = answer.address
    await nextTick()
    form.value?.submit()
  } catch {
    problem.value = t('editor.login.errors.login')
    pending.value = undefined
  }
}

// Back with the browser's own button: the page is as it was left.
useEventListener(window, 'pageshow', () => {
  pending.value = undefined
})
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

    <p>{{ t('editor.login.setup.why') }} {{ shared ? t('editor.login.setup.which') : '' }}</p>

    <div
      class="grid gap-4"
      :class="{ 'sm:grid-cols-2': shared }"
    >
      <section
        class="flex flex-col gap-4 rounded-lg border border-default p-4"
        aria-labelledby="setup-own"
      >
        <h2
          id="setup-own"
          class="font-semibold"
        >
          {{ t('editor.login.setup.own.title') }}
        </h2>
        <!-- Only where there is something to compare it with. -->
        <ul
          v-if="shared"
          class="grow space-y-2"
        >
          <SetupPoint good>{{ t('editor.login.setup.own.independent') }}</SetupPoint>
          <SetupPoint good>{{ t('editor.login.setup.own.private') }}</SetupPoint>
          <SetupPoint>{{ t('editor.login.setup.own.more') }}</SetupPoint>
        </ul>
        <p class="text-muted">
          {{ t('editor.login.setup.create') }}
        </p>
        <UButton
          icon="i-simple-icons-github"
          color="neutral"
          size="lg"
          block
          :loading="pending === 'own'"
          :disabled="!!pending"
          @click="choose('own')"
        >
          {{ t('editor.login.setup.own.button') }}
        </UButton>
      </section>

      <section
        v-if="shared"
        class="flex flex-col gap-4 rounded-lg border border-default p-4"
        aria-labelledby="setup-shared"
      >
        <h2
          id="setup-shared"
          class="font-semibold"
        >
          {{ t('editor.login.setup.shared.title') }}
        </h2>
        <p>{{ t('editor.login.setup.shared.lead') }}</p>
        <ul class="grow space-y-2">
          <SetupPoint good>{{ t('editor.login.setup.shared.easier') }}</SetupPoint>
          <SetupPoint good>{{ t('editor.login.setup.shared.support') }}</SetupPoint>
          <SetupPoint>{{ t('editor.login.setup.shared.dependent') }}</SetupPoint>
        </ul>
        <UCheckbox
          v-model="trusting"
          :label="t('editor.login.setup.shared.trust')"
        />
        <UButton
          color="neutral"
          size="lg"
          block
          :loading="pending === 'shared'"
          :disabled="!!pending || !trusting"
          @click="choose('shared')"
        >
          {{ t('editor.login.setup.shared.button') }}
        </UButton>
      </section>
    </div>

    <p
      v-if="shared"
      class="text-muted"
    >
      {{ t('editor.login.setup.later') }}
    </p>

    <form
      ref="form"
      :action="address"
      method="post"
      hidden
    >
      <input
        type="hidden"
        name="manifest"
        :value="manifest"
      >
    </form>
  </div>
</template>
