<script setup lang="ts">
// Says when a change has reached the readers. Every commit of the
// administration is followed until the host is through with it: in a dialog
// where the whole blog changes (another look, a new version of the software),
// otherwise in a notice at the edge that nobody has to answer.
import { useNow, useSessionStorage } from '@vueuse/core'

interface Watched {
  sha: string
  since: number
  state: PublishState
  // Where the host shows the build
  address?: string
}

const ASK_EVERY_MS = 4000
// Hosts begin within seconds. Without a word after this time there is none
// that reports, and no reason to ask on.
const SILENT_MS = 90 * 1000
const GIVE_UP_MS = 20 * 60 * 1000

const { t } = useI18n()
const toast = useToast()
const { target, client, signedIn } = useEditorSession()
const committed = useCommitted()
const dialog = usePublishDialog()

// Kept over a reload: a build takes longer than some people wait.
const watched = useSessionStorage<Watched[]>('blog:publishing', [])
// What the dialog shows in the end, when nothing is followed any more.
const outcome = ref<{ state: 'ready' | 'failed' | 'silent' | 'forbidden', address?: string }>()

const building = computed(() => watched.value.findLast(entry => entry.state === 'building'))
const open = computed({
  get: () => dialog.value !== undefined,
  set: (value) => { if (!value) dialog.value = undefined }
})

const publicAddress = ref<string>()
void usePublicAddress().then((address) => { publicAddress.value = address('/') })

const now = useNow({ interval: 1000 })
const elapsed = computed(() => {
  const since = building.value?.since ?? watched.value.at(-1)?.since
  if (!since) return ''
  const seconds = Math.max(0, Math.floor((now.value.getTime() - since) / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
})

function notice(content: { title: string, description?: string, icon: string, color: 'info' | 'success' | 'error', duration: number, actions?: Array<Record<string, unknown>>, ui?: { icon: string } }) {
  const whole = { actions: [], ui: { icon: '' }, ...content }
  if (toast.toasts.value.some(entry => entry.id === PUBLISH_NOTICE)) toast.update(PUBLISH_NOTICE, whole)
  else toast.add({ id: PUBLISH_NOTICE, ...whole })
}

function finish(state: 'ready' | 'failed' | 'silent' | 'forbidden', address?: string) {
  outcome.value = { state, address }
  if (open.value) return
  if (state === 'ready') {
    notice({
      title: t('editor.publish.ready'),
      icon: 'i-lucide-circle-check',
      color: 'success',
      duration: 10000,
      actions: publicAddress.value ? [{ label: t('editor.publish.view'), to: publicAddress.value, target: '_blank', color: 'neutral', variant: 'outline' }] : []
    })
  } else if (state === 'failed') {
    notice({
      title: t('editor.publish.failed'),
      description: t('editor.publish.failedHint'),
      icon: 'i-lucide-triangle-alert',
      color: 'error',
      duration: 0,
      actions: address ? [{ label: t('editor.publish.log'), to: address, target: '_blank', color: 'neutral', variant: 'outline' }] : []
    })
  } else {
    // Nobody can tell: the notice would otherwise stay for good.
    toast.remove(PUBLISH_NOTICE)
  }
}

let timer: ReturnType<typeof setTimeout> | undefined
let asking = false

async function ask() {
  timer = undefined
  if (asking || !signedIn.value) return
  asking = true
  try {
    for (const entry of [...watched.value]) {
      let statuses: CommitStatus[]
      try {
        statuses = await client().commitStatuses(target.value, entry.sha)
      } catch (error) {
        // The access has no right to read it; asking again changes nothing.
        if (error instanceof GithubError && (error.status === 403 || error.status === 404)) {
          watched.value = []
          finish('forbidden')
          return
        }
        statuses = []
      }
      const state = publishState(statuses)
      const age = Date.now() - entry.since
      // Another commit can have come in meanwhile.
      const rest = watched.value.filter(other => other.sha !== entry.sha)
      if (state === 'waiting' || state === 'building') {
        if (age > (state === 'waiting' && entry.state === 'waiting' ? SILENT_MS : GIVE_UP_MS)) {
          watched.value = rest
          if (!rest.length) finish('silent')
        } else if (state === 'building') {
          // The newer build contains everything the older ones would have brought.
          const at = watched.value.findIndex(other => other.sha === entry.sha)
          watched.value = watched.value.slice(at).map(other => other.sha === entry.sha ? { ...other, state, address: buildAddress(statuses) } : other)
        }
      } else if (state === 'skipped') {
        watched.value = rest
        if (!rest.length && open.value) finish('silent')
      } else {
        const at = watched.value.findIndex(other => other.sha === entry.sha)
        watched.value = watched.value.slice(at + 1)
        if (!watched.value.length) finish(state, buildAddress(statuses))
      }
    }
  } finally {
    asking = false
    if (watched.value.length) again()
  }
}

function again() {
  if (!timer) timer = setTimeout(ask, ASK_EVERY_MS)
}

watch(committed, (sha) => {
  if (!sha || watched.value.some(entry => entry.sha === sha)) return
  outcome.value = undefined
  watched.value = [...watched.value, { sha, since: Date.now(), state: 'waiting' }]
  again()
})

// The notice while a build runs, unless the dialog says it already.
watch([() => building.value?.sha, open], ([sha, shown]) => {
  if (shown) toast.remove(PUBLISH_NOTICE)
  else if (sha) {
    notice({
      title: t('editor.publish.building'),
      description: t('editor.publish.buildingHint'),
      icon: 'i-lucide-loader-circle',
      ui: { icon: 'animate-spin motion-reduce:animate-none' },
      color: 'info',
      duration: 0
    })
  }
})

onMounted(() => { if (watched.value.length) again() })
onBeforeUnmount(() => clearTimeout(timer))

const title = computed(() => {
  if (outcome.value?.state === 'ready') return t('editor.publish.ready')
  if (outcome.value?.state === 'failed') return t('editor.publish.failed')
  return outcome.value ? t('editor.publish.saved') : t('editor.publish.building')
})
const description = computed(() => {
  switch (outcome.value?.state) {
    case 'ready': return dialog.value === 'software' ? t('editor.publish.reloadHint') : t('editor.publish.readyHint')
    case 'failed': return t('editor.publish.failedHint')
    case 'silent': return t('editor.publish.silent')
    case 'forbidden': return t('editor.publish.forbidden')
    default: return t('editor.publish.buildingHint')
  }
})
const steps = computed(() => {
  const state = outcome.value?.state
  const running = !!building.value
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
const log = computed(() => outcome.value ? outcome.value.address : building.value?.address)
const reload = () => window.location.reload()
</script>

<template>
  <UModal
    v-model:open="open"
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
        v-if="outcome?.state === 'ready' && dialog === 'software'"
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
</template>
