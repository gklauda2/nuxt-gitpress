<script setup lang="ts">
import { useClipboard, useEventListener, useTimeoutFn } from '@vueuse/core'

// Sign-in by code: the server gets a short code from GitHub, the user enters
// it there, and this window goes on by itself once that happened.
const props = defineProps<{
  // Where to go afterwards, a path of the editor.
  next: string
}>()

type State = 'pending' | 'expired' | 'denied' | 'done' | 'account' | 'access'

const { t } = useI18n()
const { fetch: loadSession } = useUserSession()
const { copy, copied } = useClipboard({ legacy: true })

const pending = ref(false)
const given = ref<{ code: string, address: string }>()
const problem = ref<string>()
// Signed in at GitHub, but the App has no access to the repository yet.
const access = ref<{ install?: string }>()

const wait = ref(5000)
const { start: checkLater, stop } = useTimeoutFn(check, wait, { immediate: false })

function showCode(answer: { code: string, address: string, interval: number }) {
  given.value = answer
  wait.value = answer.interval * 1000
  checkLater()
}

// Goes on where this browser was before the page was loaded anew.
onMounted(async () => {
  pending.value = true
  try {
    const answer = await $fetch('/api/sign-in/state')
    if (answer.state === 'pending') showCode(answer)
    else if (answer.state === 'access') await check()
  } catch {
    // Then the sign-in begins with the button.
  } finally {
    pending.value = false
  }
})

// Back from GitHub, where the App was given access: no need to say so.
useEventListener('focus', () => {
  if (access.value && !pending.value) check()
})

async function begin() {
  pending.value = true
  problem.value = undefined
  access.value = undefined
  try {
    const answer = await $fetch<{ code: string, address: string, interval: number }>('/api/sign-in/start', { method: 'POST' })
    showCode(answer)
  } catch {
    problem.value = t('editor.login.errors.login')
  } finally {
    pending.value = false
  }
}

// One question at a time: coming back to the window and pressing its button
// happen in the same moment.
let asking: Promise<void> | undefined
function check() {
  asking ??= inTurn(ask).finally(() => { asking = undefined })
  return asking
}

// Two windows of a browser share the session. Asking at the same time, the
// slower one would write over the sign-in the other has just received.
async function inTurn(task: () => Promise<void>) {
  if (!navigator.locks) return await task()
  await navigator.locks.request('gitpress-sign-in', task)
}

async function ask() {
  let answer: { state: State, interval?: number, install?: string }
  try {
    answer = await $fetch('/api/sign-in/check', { method: 'POST' })
  } catch {
    // A connection that failed once is no reason to begin anew.
    if (given.value) checkLater()
    else problem.value = t('editor.login.errors.login')
    return
  }
  if (answer.state === 'pending') {
    wait.value = (answer.interval ?? 5) * 1000
    checkLater()
    return
  }
  given.value = undefined
  if (answer.state === 'done') {
    await loadSession()
    await navigateTo(props.next, { replace: true })
  } else if (answer.state === 'access') {
    access.value = { install: answer.install }
  } else {
    access.value = undefined
    problem.value = answer.state === 'account' ? t('editor.login.errors.account') : t(`editor.login.device.${answer.state}`)
  }
}

async function checkAgain() {
  pending.value = true
  problem.value = undefined
  await check()
  if (access.value) problem.value = t('editor.login.device.stillNoAccess')
  pending.value = false
}

onBeforeUnmount(stop)
</script>

<template>
  <div>
    <!-- Read out when it changes: the code, then what came of it. -->
    <div aria-live="polite">
      <UAlert
        v-if="problem"
        color="error"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :description="problem"
        class="mb-4"
      />

      <div
        v-if="given"
        class="space-y-4"
      >
        <p>{{ t('editor.login.device.enter') }}</p>
        <div class="flex items-center justify-center gap-2 rounded-lg border border-default bg-elevated p-4">
          <code class="font-mono text-2xl font-semibold tracking-widest">{{ given.code }}</code>
          <UButton
            :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
            color="neutral"
            variant="ghost"
            :aria-label="copied ? t('editor.login.device.copied') : t('editor.login.device.copy')"
            @click="copy(given.code)"
          />
        </div>
        <UButton
          icon="i-simple-icons-github"
          color="neutral"
          size="lg"
          block
          :to="given.address"
          target="_blank"
        >
          {{ t('editor.login.device.open') }}
        </UButton>
        <p class="flex items-center gap-2 text-muted">
          <UIcon
            name="i-lucide-loader-circle"
            class="shrink-0 animate-spin motion-reduce:animate-none"
          />
          {{ t('editor.login.device.waiting') }}
        </p>
        <p class="text-muted">
          {{ t('editor.login.device.place') }}
        </p>
        <p class="text-muted">
          {{ t('editor.login.device.warning') }}
        </p>
      </div>

      <div
        v-else-if="access"
        class="space-y-4"
      >
        <p>{{ t('editor.login.device.access') }}</p>
        <UButton
          v-if="access.install"
          icon="i-simple-icons-github"
          color="neutral"
          size="lg"
          block
          :to="access.install"
          target="_blank"
        >
          {{ t('editor.login.device.install') }}
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          size="lg"
          block
          :loading="pending"
          @click="checkAgain"
        >
          {{ t('editor.login.device.again') }}
        </UButton>
      </div>
    </div>

    <UButton
      v-if="!given && !access"
      icon="i-simple-icons-github"
      color="neutral"
      size="lg"
      block
      :loading="pending"
      @click="begin"
    >
      {{ t('editor.login.signIn') }}
    </UButton>
  </div>
</template>
