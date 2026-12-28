<script setup lang="ts">
import { useClipboard, useEventListener, useTimeoutFn } from '@vueuse/core'

// Sign-in by code: the server gets a short code from GitHub, the user enters
// it there, and this window goes on by itself once that happened.
const props = defineProps<{
  // Where to go afterwards, a path of the editor.
  next: string
  // The blog is being given its GitHub App: the steps follow each other
  // without a button to begin with.
  settingUp?: boolean
}>()

const emit = defineEmits<{ step: [step: SetupStep] }>()

type State = 'pending' | 'expired' | 'denied' | 'done' | 'account' | 'access' | 'public'

const { t } = useI18n()
const { fetch: loadSession } = useUserSession()
const { copy, copied } = useClipboard({ legacy: true })

const pending = ref(false)
const given = ref<{ code: string, address: string }>()
const problem = ref<string>()
// Signed in at GitHub, but the App has no access to the repository yet.
const access = ref<{ install?: string, login?: string }>()
// The repository, as long as everyone can read it.
const open = ref<string>()
// The App does not sign in by code yet; its owner allows that at GitHub.
// The link names the words to look for, so that the browser scrolls to them.
const switchAt = ref<string>()
const toast = useToast()
const { pending: startingOver, problem: notStartedOver, startOver } = useStartOver()
watch(notStartedOver, (message) => { problem.value = message })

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
    else if (props.settingUp) await begin()
  } catch {
    // Then the sign-in begins with the button.
  } finally {
    pending.value = false
  }
})

// Back from GitHub, where the App was allowed something: no need to say so.
useEventListener('focus', () => {
  if (pending.value) return
  if (access.value || open.value) check()
  else if (switchAt.value) begin()
})

watchEffect(() => {
  emit('step', access.value || open.value ? 'access' : 'code')
})

async function begin() {
  pending.value = true
  problem.value = undefined
  access.value = undefined
  try {
    const answer = await $fetch('/api/sign-in/start', { method: 'POST' })
    if ('switchAt' in answer) {
      switchAt.value = answer.switchAt
      return
    }
    switchAt.value = undefined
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
  let answer: { state: State, interval?: number, install?: string, repository?: string, login?: string, unfinished?: boolean }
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
  open.value = answer.state === 'public' ? answer.repository : undefined
  if (open.value) {
    access.value = undefined
    problem.value = undefined
    return
  }
  if (answer.state === 'done') {
    await loadSession()
    if (answer.unfinished) toast.add({ title: t('editor.login.setup.unfinished'), color: 'warning', icon: 'i-lucide-triangle-alert', duration: 0 })
    await navigateTo(props.next, { replace: true })
  } else if (answer.state === 'access') {
    access.value = { install: answer.install, login: answer.login }
  } else {
    access.value = undefined
    problem.value = answer.state === 'account' ? t('editor.login.errors.account') : t(`editor.login.device.${answer.state}`)
  }
}

async function switched() {
  await begin()
  if (switchAt.value) problem.value = t('editor.login.setup.stillOff')
}

async function checkAgain() {
  pending.value = true
  problem.value = undefined
  await check()
  if (open.value) problem.value = t('editor.login.setup.private.still')
  if (access.value) problem.value = t('editor.login.device.stillNoAccess', { account: access.value.login ?? '' })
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
        v-else-if="switchAt"
        class="space-y-4"
      >
        <p>{{ t('editor.login.setup.switch') }}</p>
        <SetupClicks
          :title="t('editor.login.setup.clicks')"
          :clicks="[t('editor.login.setup.switchTick'), t('editor.login.setup.switchSave')]"
        />
        <UButton
          icon="i-simple-icons-github"
          color="neutral"
          size="lg"
          block
          :to="`${switchAt}#:~:text=Enable%20Device%20Flow`"
          target="_blank"
        >
          {{ t('editor.login.setup.openSwitch') }}
        </UButton>
        <UButton
          color="neutral"
          variant="outline"
          size="lg"
          block
          :loading="pending"
          @click="switched"
        >
          {{ t('editor.login.setup.switched') }}
        </UButton>
        <p class="text-muted">
          {{ t('editor.login.setup.switchWaiting') }}
        </p>
      </div>

      <SetupPrivate
        v-else-if="open"
        :repository="open"
        :pending="pending"
        @again="checkAgain"
      />

      <div
        v-else-if="access"
        class="space-y-4"
      >
        <p>{{ t('editor.login.device.access') }}</p>
        <SetupClicks
          :title="t('editor.login.setup.installClicks')"
          :clicks="[t('editor.login.setup.installOnly'), t('editor.login.setup.installPick'), t('editor.login.setup.installPress')]"
        />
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
      v-if="!given && !access && !open && !switchAt"
      icon="i-simple-icons-github"
      color="neutral"
      size="lg"
      block
      :loading="pending"
      @click="begin"
    >
      {{ t('editor.login.signIn') }}
    </UButton>

    <UButton
      v-if="settingUp"
      color="neutral"
      variant="link"
      class="mt-4 px-0"
      :disabled="pending"
      :loading="startingOver"
      @click="startOver"
    >
      {{ t('editor.login.setup.startOver') }}
    </UButton>
  </div>
</template>
