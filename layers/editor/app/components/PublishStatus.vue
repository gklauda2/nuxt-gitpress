<script setup lang="ts">
// Says when a change has reached the readers. Every commit of the
// administration is followed until the host is through with it: in a dialog
// where the whole blog changes (another look, a new version of the software),
// otherwise small at the edge (`PublishProgress.vue`). Whoever closes the
// dialog to go on working finds it there as well.
// What is shown when is decided in `publishTracker.ts`.
import { useNow, useSessionStorage } from '@vueuse/core'

const ASK_EVERY_MS = 4000
const READY_MS = 10 * 1000

const { t } = useI18n()
const { target, client, signedIn } = useEditorSession()
const committed = useCommitted()
const { mayPublish } = usePublishRights()
const dialog = usePublishDialog()

// Kept over a reload: a build takes longer than some people wait.
const tracker = useSessionStorage<PublishTracker>('blog:publishing-state', { commits: [] })
const outcome = computed(() => shownOutcome(tracker.value))
const current = computed(() => runningCommit(tracker.value) ?? tracker.value.commits.at(-1))
const software = computed(() => !!tracker.value.software)

const open = computed({
  get: () => dialog.value !== undefined,
  set: (value) => {
    if (value) return
    // Someone who saves first still finds the button to load the page anew.
    if (outcome.value && !(software.value && outcome.value.state === 'ready')) tracker.value = closeOutcome(tracker.value)
    dialog.value = undefined
  }
})
const publicAddress = ref<string>()
void usePublicAddress().then((address) => { publicAddress.value = address('/') })

const now = useNow({ interval: 1000 })
const elapsed = computed(() => {
  if (!current.value) return ''
  const time = clockTime((now.value.getTime() - current.value.since) / 1000)
  return lastSeconds.value === undefined ? time : `${time} · ${t('editor.publish.last', { time: clockTime(lastSeconds.value) })}`
})

// How long it took the last time, as far as GitHub knows.
const lastSeconds = ref<number>()
let lastAskedFor = ''
async function askLast(sha: string) {
  if (lastAskedFor === sha) return
  lastAskedFor = sha
  lastSeconds.value = undefined
  const seconds = await client().lastBuildSeconds(target.value, sha).catch(() => undefined)
  if (lastAskedFor === sha) lastSeconds.value = seconds
}

let timer: ReturnType<typeof setTimeout> | undefined
let asking = false

async function ask() {
  timer = undefined
  if (asking || !signedIn.value) return
  asking = true
  try {
    for (const { sha } of [...tracker.value.commits]) {
      let statuses: CommitStatus[] = []
      try {
        statuses = await client().commitStatuses(target.value, sha)
      } catch (error) {
        // The access has no right to read it; asking again changes nothing.
        if (error instanceof GithubError && (error.status === 403 || error.status === 404)) {
          tracker.value = endWithoutWord(tracker.value, 'forbidden', open.value)
          return
        }
      }
      tracker.value = reportCommit(tracker.value, sha, { state: publishState(statuses), address: buildAddress(statuses), reason: failureReason(statuses) }, Date.now(), open.value)
    }
  } finally {
    asking = false
    if (tracker.value.commits.length) again()
  }
}

function again() {
  if (!timer) timer = setTimeout(ask, ASK_EVERY_MS)
}

watch(committed, (sha) => {
  // The host builds it with the next change of the owner, not now.
  if (!mayPublish.value) return
  tracker.value = followCommit(tracker.value, sha, Date.now())
  if (tracker.value.commits.length) again()
})

// Opened by a change, not by a click on the small display. After the commit:
// that comes first, and is the one the dialog is about.
let reopened = false
watch(dialog, (kind) => {
  if (kind && !reopened) tracker.value = wantDialog(tracker.value, kind)
})

const building = computed(() => tracker.value.commits.findLast(commit => commit.state === 'building')?.sha)
watch(building, (sha) => { if (sha && signedIn.value) void askLast(sha) }, { immediate: true })

// Small at the edge, as long as the dialog does not say it itself.
const aside = computed(() => open.value ? undefined : asideState(tracker.value))
const progress = useTemplateRef('progress')

// Good news goes by itself, but not from under the pointer or the focus.
let hiding: ReturnType<typeof setTimeout> | undefined
function hideReady() {
  if (progress.value?.inUse()) hiding = setTimeout(hideReady, 2000)
  else tracker.value = closeOutcome(tracker.value)
}
watch(aside, (state) => {
  clearTimeout(hiding)
  if (state === 'ready' && !software.value) hiding = setTimeout(hideReady, READY_MS)
}, { immediate: true })

function showDialog() {
  reopened = true
  dialog.value = software.value ? 'software' : 'look'
}

async function dismiss() {
  tracker.value = dismissAside(tracker.value)
  await nextTick()
  if (!aside.value) focusScreen()
}

// The button that opened the dialog is disabled or gone by now: the focus goes
// to the small display, or else to the screen.
async function giveFocusBack(event: Event) {
  reopened = false
  event.preventDefault()
  await nextTick()
  if (progress.value) progress.value.focus()
  else focusScreen()
}

onMounted(() => {
  tracker.value = afterReload(tracker.value)
  if (tracker.value.commits.length) again()
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  clearTimeout(hiding)
})

const title = computed(() => {
  if (outcome.value?.state === 'ready') return t('editor.publish.ready')
  if (outcome.value?.state === 'failed') return t('editor.publish.failed')
  return outcome.value ? t('editor.publish.saved') : t('editor.publish.building')
})
const description = computed(() => {
  switch (outcome.value?.state) {
    case 'ready': return software.value ? t('editor.publish.reloadHint') : t('editor.publish.readyHint')
    case 'failed': return t('editor.publish.failedHint')
    case 'silent': return t('editor.publish.silent')
    case 'forbidden': return t('editor.publish.forbidden')
    default: return t('editor.publish.buildingHint')
  }
})
const steps = computed(() => {
  const state = outcome.value?.state
  const running = !!current.value && current.value.state === 'building'
  return [
    { label: t('editor.publish.steps.saved'), mark: 'done' },
    { label: t(state === 'ready' ? 'editor.publish.steps.built' : 'editor.publish.steps.building'), mark: state === 'ready' ? 'done' : state === 'failed' ? 'failed' : 'running', time: !state && running },
    { label: t('editor.publish.steps.online'), mark: state === 'ready' ? 'done' : 'open' }
  ]
})
const MARKS: Record<string, { icon: string, class: string }> = {
  done: { icon: 'i-lucide-circle-check', class: 'text-success' },
  running: { icon: 'i-lucide-loader-circle', class: 'animate-spin text-primary motion-reduce:animate-none' },
  failed: { icon: 'i-lucide-circle-x', class: 'text-error' },
  open: { icon: 'i-lucide-circle', class: 'text-dimmed' }
}
const log = computed(() => outcome.value ? outcome.value.address : current.value?.address)
const reload = () => window.location.reload()
</script>

<template>
  <UModal
    v-model:open="open"
    :content="{ onCloseAutoFocus: giveFocusBack }"
    :title="title"
    :description="description"
    :ui="{ footer: 'flex-wrap justify-end' }"
  >
    <template
      v-if="outcome?.state !== 'silent' && outcome?.state !== 'forbidden'"
      #body
    >
      <ol class="space-y-3">
        <li
          v-for="step in steps"
          :key="step.label"
          class="flex items-center gap-3"
          :class="step.mark === 'open' ? 'text-muted' : 'text-default'"
        >
          <UIcon
            :name="MARKS[step.mark]!.icon"
            class="size-5 shrink-0"
            :class="MARKS[step.mark]!.class"
          />
          <span>{{ step.label }}</span>
          <span
            v-if="step.time"
            class="ms-auto text-muted tabular-nums"
          >{{ elapsed }}</span>
        </li>
      </ol>
      <!-- In the words of the host, which are English. -->
      <p
        v-if="outcome?.reason"
        lang="en"
        dir="ltr"
        class="mt-4 rounded-md bg-elevated px-3 py-2 text-sm wrap-anywhere"
      >
        {{ outcome.reason }}
      </p>
      <!-- Said aloud when it changes; the running time is not. -->
      <p
        class="sr-only"
        role="status"
      >
        {{ title }}
      </p>
    </template>
    <template #footer>
      <UButton
        v-if="log"
        color="neutral"
        variant="link"
        :to="log"
        target="_blank"
        trailing-icon="i-lucide-external-link"
        class="me-auto px-0"
      >
        {{ t('editor.publish.log') }}
      </UButton>
      <UButton
        color="neutral"
        variant="outline"
        @click="open = false"
      >
        {{ outcome ? t('editor.publish.close') : t('editor.publish.goOn') }}
      </UButton>
      <UButton
        v-if="outcome?.state === 'ready' && software"
        icon="i-lucide-refresh-cw"
        @click="reload"
      >
        {{ t('editor.publish.reload') }}
      </UButton>
      <UButton
        v-else-if="outcome?.state === 'ready' && publicAddress"
        icon="i-lucide-external-link"
        :to="publicAddress"
        target="_blank"
      >
        {{ t('editor.publish.view') }}
      </UButton>
    </template>
  </UModal>

  <!-- The same for the small display: the element is there before its text. -->
  <p
    class="sr-only"
    role="status"
  >
    {{ aside ? title : '' }}
  </p>
  <PublishProgress
    v-if="aside"
    ref="progress"
    :state="aside"
    :title="title"
    :detail="aside === 'building' ? elapsed : undefined"
    @open="showDialog"
    @close="dismiss"
  >
    <UButton
      v-if="aside === 'failed' && outcome?.address"
      size="sm"
      color="neutral"
      variant="outline"
      :to="outcome.address"
      target="_blank"
    >
      {{ t('editor.publish.log') }}
    </UButton>
    <UButton
      v-else-if="aside === 'ready' && software"
      size="sm"
      @click="reload"
    >
      {{ t('editor.publish.reload') }}
    </UButton>
    <UButton
      v-else-if="aside === 'ready' && publicAddress"
      size="sm"
      color="neutral"
      variant="outline"
      :to="publicAddress"
      target="_blank"
    >
      {{ t('editor.publish.view') }}
    </UButton>
  </PublishProgress>
</template>
