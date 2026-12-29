<script setup lang="ts">
// Import of a WordPress blog: choose the export, see what is in it, start.
// From then on the page shows how far the run at GitHub is.
definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const language = useInterfaceLanguage()
const readOnlyHint = useReadOnlyHint()
const { available, summary, reading, starting, problem, run, late, looking, changing, repositoryAddress, choose, start, again, discard, forget } = useBlogImport()

const files = ref<File[] | null>(null)
// The field adds to what it holds; a file chosen after a wrong one replaces it.
watch(files, (chosen) => {
  if (!chosen?.length) return
  void choose([...chosen])
  files.value = null
})

const number = (value: number) => value.toLocaleString(language.value)
const found = computed(() => summary.value
  ? [
      { label: t('editor.import.found.posts'), value: summary.value.posts },
      { label: t('editor.import.found.pages'), value: summary.value.pages },
      { label: t('editor.import.found.drafts'), value: summary.value.drafts },
      { label: t('editor.import.found.files'), value: summary.value.files }
    ]
  : [])
const notes = computed(() => summary.value
  ? [
      t('editor.import.notes.existing'),
      t('editor.import.notes.addresses'),
      t('editor.import.notes.images'),
      ...(summary.value.locked ? [t('editor.import.notes.locked', { count: number(summary.value.locked) })] : []),
      t('editor.import.notes.comments')
    ]
  : [])

const running = computed(() => run.value && run.value.step !== 'done' && run.value.step !== 'failed' ? run.value : undefined)
const progress = computed(() => {
  const state = running.value
  if (!state) return ''
  return state.step === 'files'
    ? t('editor.import.running.files', { done: number(state.done), of: number(state.of) })
    : t(`editor.import.running.${state.step}`)
})
// Said aloud: which step it is, not every single number.
const spoken = computed(() => {
  if (run.value?.step === 'done') return t('editor.import.done.title')
  if (run.value?.step === 'failed' && run.value.reason !== 'cancelled') return `${t('editor.import.failed.title')}. ${t(`editor.import.failed.${run.value.reason}`)}`
  if (reading.value !== undefined) return t('editor.import.choose.reading')
  return running.value?.step === 'files' ? t('editor.import.found.files') : progress.value
})
const share = computed(() => running.value?.step === 'files' && running.value.of ? Math.round(running.value.done / running.value.of * 100) : null)
const actionsPage = computed(() => repositoryAddress.value ? `${repositoryAddress.value}/actions` : undefined)

// One view makes way for another, and the button that was pressed goes with
// it: whoever works by keyboard goes on at the beginning of the new one.
const view = computed(() => running.value ? 'running' : run.value?.step === 'done' ? 'done' : run.value?.step === 'failed' && run.value.reason !== 'cancelled' ? 'failed' : summary.value ? 'found' : 'start')
const content = useTemplateRef('content')
watch(view, async () => {
  if (looking.value) return
  await nextTick()
  if (!document.activeElement || document.activeElement === document.body) content.value?.focus()
})

const problemText = computed(() => problem.value ? t(`editor.import.errors.${problem.value}`) : '')

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.import.title') }), robots: 'noindex' })
</script>

<template>
  <AdminPanel :title="t('editor.import.title')">
    <ViewOnlyNotice />

    <UAlert
      v-if="problem"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      :title="problemText"
      role="alert"
      class="max-w-3xl shrink-0"
    />

    <p
      class="sr-only"
      role="status"
    >
      {{ spoken }}
    </p>

    <div
      ref="content"
      tabindex="-1"
      class="outline-none"
    >
      <!-- A run that is going on -->
      <section
        v-if="running"
        class="grid max-w-3xl gap-4"
        aria-labelledby="import-running"
      >
        <h2
          id="import-running"
          class="text-base font-semibold text-highlighted"
        >
          {{ t('editor.import.running.title') }}
        </h2>
        <UProgress
          :model-value="share"
          :aria-label="t('editor.import.running.title')"
        />
        <p class="tabular-nums">
          {{ progress }}
        </p>
        <p class="text-muted">
          {{ t('editor.import.running.leave') }}
        </p>
        <UAlert
          v-if="late"
          color="warning"
          variant="subtle"
          icon="i-lucide-clock-alert"
          :title="t('editor.import.running.late')"
        />
        <div class="flex flex-wrap gap-3">
          <UButton
            v-if="'address' in running && running.address || late && actionsPage"
            :to="'address' in running && running.address || actionsPage"
            target="_blank"
            color="neutral"
            variant="outline"
            trailing-icon="i-lucide-external-link"
          >
            {{ t('editor.import.running.log') }}
          </UButton>
          <UButton
            color="neutral"
            variant="ghost"
            :loading="changing"
            @click="discard"
          >
            {{ t('editor.import.running.cancel') }}
          </UButton>
        </div>
      </section>

      <!-- It is through -->
      <section
        v-else-if="run?.step === 'done'"
        class="grid max-w-3xl gap-4"
      >
        <UAlert
          color="success"
          variant="subtle"
          icon="i-lucide-circle-check"
          :title="t('editor.import.done.title')"
          :description="t('editor.import.done.counts', { posts: number(run.posts), pages: number(run.pages), files: number(run.files) })"
        />
        <p v-if="run.missing">
          {{ t('editor.import.done.missing', { missing: number(run.missing) }) }}
        </p>
        <p v-if="run.skipped">
          {{ t('editor.import.done.skipped', { skipped: number(run.skipped) }) }}
        </p>
        <p class="text-muted">
          {{ t('editor.import.done.hint') }}
        </p>
        <div class="flex flex-wrap gap-3">
          <UButton
            to="/"
            icon="i-lucide-file-text"
            @click="forget"
          >
            {{ t('editor.import.done.posts') }}
          </UButton>
          <UButton
            v-if="run.address"
            :to="run.address"
            target="_blank"
            color="neutral"
            variant="outline"
            trailing-icon="i-lucide-external-link"
          >
            {{ t('editor.import.done.report') }}
          </UButton>
        </div>
      </section>

      <!-- It stopped -->
      <section
        v-else-if="run?.step === 'failed' && run.reason !== 'cancelled'"
        class="grid max-w-3xl gap-4"
      >
        <UAlert
          color="error"
          variant="subtle"
          icon="i-lucide-circle-x"
          :title="t('editor.import.failed.title')"
          :description="t(`editor.import.failed.${run.reason}`)"
        />
        <p class="text-muted">
          {{ t('editor.import.failed.unchanged') }}
        </p>
        <div class="flex flex-wrap gap-3">
          <UButton
            v-if="run.reason !== 'size'"
            icon="i-lucide-rotate-cw"
            :loading="changing"
            @click="again"
          >
            {{ t('editor.import.failed.again') }}
          </UButton>
          <UButton
            color="neutral"
            variant="outline"
            :disabled="changing"
            @click="discard"
          >
            {{ t('editor.import.failed.discard') }}
          </UButton>
          <UButton
            v-if="run.address"
            :to="run.address"
            target="_blank"
            color="neutral"
            variant="link"
            trailing-icon="i-lucide-external-link"
          >
            {{ t('editor.import.done.report') }}
          </UButton>
        </div>
      </section>

      <!-- What is in the file -->
      <section
        v-else-if="summary"
        class="grid max-w-3xl gap-6"
        aria-labelledby="import-found"
      >
        <div class="grid gap-3">
          <h2
            id="import-found"
            class="text-base font-semibold text-highlighted"
          >
            {{ t('editor.import.found.title') }}
          </h2>
          <dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
            <dt class="text-muted">
              {{ t('editor.import.found.blog') }}
            </dt>
            <dd class="min-w-0 break-words">
              <bdi>{{ summary.title }}</bdi>
              <bdi
                v-if="summary.address"
                class="block text-sm text-muted"
                dir="ltr"
              >{{ summary.address }}</bdi>
            </dd>
            <template
              v-for="entry in found"
              :key="entry.label"
            >
              <dt class="text-muted">
                {{ entry.label }}
              </dt>
              <dd class="tabular-nums">
                {{ number(entry.value) }}
              </dd>
            </template>
          </dl>
        </div>
        <div class="grid gap-3">
          <h2 class="text-base font-semibold text-highlighted">
            {{ t('editor.import.notes.title') }}
          </h2>
          <ul class="list-disc space-y-1 ps-5 text-muted">
            <li
              v-for="note in notes"
              :key="note"
            >
              {{ note }}
            </li>
          </ul>
        </div>
        <div class="flex flex-wrap gap-3">
          <UTooltip :text="readOnlyHint">
            <span>
              <UButton
                icon="i-lucide-import"
                :loading="starting"
                :disabled="!available"
                @click="start"
              >
                {{ t('editor.import.start') }}
              </UButton>
            </span>
          </UTooltip>
          <UButton
            color="neutral"
            variant="outline"
            :disabled="starting"
            @click="choose([])"
          >
            {{ t('editor.import.other') }}
          </UButton>
        </div>
      </section>

      <!-- The beginning -->
      <div
        v-else-if="!looking"
        class="grid max-w-3xl gap-6"
      >
        <p>{{ t('editor.import.intro') }}</p>
        <section
          class="grid gap-3"
          aria-labelledby="import-how"
        >
          <h2
            id="import-how"
            class="text-base font-semibold text-highlighted"
          >
            {{ t('editor.import.how.title') }}
          </h2>
          <ol class="list-decimal space-y-1 ps-5">
            <li>{{ t('editor.import.how.export') }}</li>
            <li>{{ t('editor.import.how.online') }}</li>
          </ol>
        </section>
        <UFormField
          :label="t('editor.import.choose.label')"
          :help="t('editor.import.choose.hint')"
        >
          <UFileUpload
            v-model="files"
            multiple
            accept=".xml,text/xml,application/xml"
            icon="i-lucide-file-up"
            :label="t('editor.import.choose.drop')"
            :preview="false"
            :disabled="reading !== undefined"
            class="min-h-36 w-full"
          />
        </UFormField>
        <div
          v-if="reading !== undefined"
          class="grid gap-2"
        >
          <UProgress
            :model-value="Math.round(reading * 100)"
            :aria-label="t('editor.import.choose.reading')"
          />
          <p class="text-muted">
            {{ t('editor.import.choose.reading') }}
          </p>
        </div>
      </div>
    </div>
  </AdminPanel>
</template>
