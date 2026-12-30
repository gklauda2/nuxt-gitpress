<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import { serializeTheme } from '../../../../../theme-format.mjs'

// A new theme with the help of an AI chat of one's own: find a WordPress theme
// to follow, carry the prompt to the chat, bring the answer back, look at the
// blog in it, save.
definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const toast = useToast()
const assistant = useThemeAssistant()
const { model, readingSource, sourceFailed, readSource, pictureOf, prompt, answer, checking, checked, attempts, attempt, accept } = assistant
const { copyText, copyPicture } = useClipboardCopy()

const STEPS = ['find', 'prompt', 'answer', 'preview', 'save'] as const
type Step = typeof STEPS[number]
const step = ref<Step>('find')
const icons: Record<Step, string> = { find: 'i-lucide-search', prompt: 'i-lucide-copy', answer: 'i-lucide-clipboard-paste', preview: 'i-lucide-eye', save: 'i-lucide-save' }
const previewFailed = ref('')
const reachable = (name: Step) => name === 'find' || (name === 'save' ? Boolean(attempt.value) && !previewFailed.value : name === 'preview' ? Boolean(attempt.value) : Boolean(model.value))
const items = computed(() => STEPS.map(name => ({ value: name, title: t(`editor.newTheme.steps.${name}`), icon: icons[name], disabled: saving.value || !reachable(name) })))
const position = computed(() => STEPS.indexOf(step.value) + 1)

// The view changes and the button that was pressed goes with it: whoever works
// by keyboard goes on at the heading of the new step.
const heading = useTemplateRef('heading')
watch(step, async () => {
  await nextTick()
  heading.value?.focus()
})

// --- 2: the prompt -------------------------------------------------------------
const picture = computed(() => model.value?.listed ? pictureOf(model.value.listed) : '')
async function pictureOfModel(): Promise<Blob> {
  if (!model.value?.listed) throw new Error('No picture')
  return await $fetch<Blob>(pictureOf(model.value.listed, true), { responseType: 'blob' })
}

// --- 3: the answer ---------------------------------------------------------------
function look() {
  accept()
  step.value = 'preview'
}

// --- 4: the preview ----------------------------------------------------------------
const frame = useTemplateRef('frame')
const view = ref<ThemeView>('home')
const views = computed(() => (['home', 'post', 'page'] as const).map(value => ({ value, label: t(`editor.newTheme.preview.${value}`) })))
const DEVICES = [
  { key: 'phone', icon: 'i-lucide-smartphone', width: 375 },
  { key: 'desktop', icon: 'i-lucide-monitor', width: 1100 }
] as const
const width = ref<number>(1100)
const measures = ref('')

function shown(result: { measures: string, failed?: string }) {
  measures.value = result.measures
  previewFailed.value = result.failed ?? ''
}

const wishes = ref('')
const message = computed(() => wishMessage(wishes.value, [
  ...(previewFailed.value ? [{ kind: 'value' as const, stop: true, text: `The preview could not be made: ${previewFailed.value}` }] : []),
  ...attempt.value?.problems ?? []
], measures.value))
async function copyWishes(newConversation = false) {
  if (!attempt.value) return
  const text = newConversation ? restartMessage(prompt.value, serializeTheme(attempt.value.theme), message.value) : message.value
  await copyText(text, t('editor.newTheme.copied'))
}
async function drawn(): Promise<Blob> {
  const drawing = await frame.value?.draw('image/png', width.value)
  if (!drawing) throw new Error('No picture')
  return drawing
}
function pasteNext() {
  wishes.value = ''
  step.value = 'answer'
}

// --- 5: saving -----------------------------------------------------------------------
const store = useThemeStore()
const { demo } = useEditorSession()
const readOnlyHint = useReadOnlyHint()
const publishDialog = usePublishDialog()
const { mayPublish, afterSaving } = usePublishRights()
const title = ref('')
const use = ref(true)
const saving = ref(false)
const saved = ref(false)
watch(attempt, (next, before) => {
  // A name the user has given stays.
  if (next && (!title.value || title.value === before?.theme.title)) title.value = next.theme.title || model.value?.name || ''
})
const name = computed(() => store.nameOf(title.value))
const nameProblem = computed(() => {
  if (!title.value.trim()) return ''
  if (!name.value) return t('editor.newTheme.save.unusable')
  return store.isTaken(name.value) ? t('editor.newTheme.save.taken') : ''
})

// In the size the pictures of all themes have.
async function pictureForList(): Promise<Blob | undefined> {
  view.value = 'home'
  width.value = 1100
  return await frame.value?.draw('image/webp', 800)
}

async function save() {
  if (!attempt.value || !name.value || nameProblem.value || previewFailed.value || saving.value) return
  if (demo) {
    toast.add({ id: 'demo', title: t('editor.demo.notSaved'), description: t('editor.demo.hint'), color: 'info', icon: 'i-lucide-flask-conical' })
    return
  }
  if (!store.canSave.value) return
  saving.value = true
  const theme = { ...attempt.value.theme, title: title.value.trim() }
  const folder = name.value
  try {
    // Without a picture the theme is there all the same.
    const drawing = await pictureForList()
    // What cannot be shown cannot be built either; the preview says why.
    if (previewFailed.value) return
    await store.saveTheme(theme, folder, drawing, use.value, t('editor.newTheme.save.taken'))
    saved.value = true
    if (use.value && mayPublish.value) publishDialog.value = 'look'
    else toast.add({ id: 'saved', title: t('editor.post.saved'), description: use.value ? afterSaving() : undefined, color: 'success', icon: 'i-lucide-check' })
    await navigateTo('/themes')
  } catch (error) {
    toast.add({ title: t('editor.post.notSaved'), description: error instanceof Error ? error.message : t('editor.common.unknownError'), color: 'error', icon: 'i-lucide-triangle-alert', duration: 0 })
  } finally {
    saving.value = false
  }
}

// The versions are only in this window.
const wouldLose = () => !saved.value && (attempts.value.length > 0 || Boolean(checked.value?.attempt))
useEventListener('beforeunload', (event: BeforeUnloadEvent) => {
  if (wouldLose()) event.preventDefault()
})
onBeforeRouteLeave(() => {
  if (wouldLose() && !window.confirm(t('editor.newTheme.confirmLeave'))) return false
})

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.newTheme.title') }), robots: 'noindex' })
</script>

<template>
  <AdminPanel :title="t('editor.newTheme.title')">
    <ViewOnlyNotice />

    <!-- The stepper announces its steps in English only; that is hidden, and
         the line below says it in the language of the interface. -->
    <UStepper
      v-model="step"
      :items="items"
      :linear="false"
      size="sm"
      class="w-full shrink-0"
      :ui="{ root: '[&>[aria-live]]:hidden', title: 'max-sm:sr-only' }"
    />
    <p
      class="sr-only"
      role="status"
    >
      {{ t('editor.newTheme.progress', { step: position, total: STEPS.length }) }}
    </p>

    <h2
      ref="heading"
      tabindex="-1"
      class="text-lg font-semibold text-highlighted outline-none"
    >
      {{ t(`editor.newTheme.headings.${step}`) }}
    </h2>

    <ThemeSearch
      v-if="step === 'find'"
      :assistant="assistant"
      @chosen="step = 'prompt'"
    />

    <!-- 2: carry the prompt to the chat -->
    <div
      v-else-if="step === 'prompt' && model"
      class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <ol class="grid gap-6">
        <li class="grid justify-items-start gap-3">
          <p>{{ t('editor.newTheme.prompt.first', { name: model.name }) }}</p>
          <UButton
            icon="i-lucide-copy"
            :loading="readingSource"
            @click="copyText(prompt, t('editor.newTheme.copied'))"
          >
            {{ readingSource ? t('editor.newTheme.prompt.reading') : t('editor.newTheme.prompt.copy') }}
          </UButton>
          <UAlert
            v-if="sourceFailed"
            color="warning"
            variant="subtle"
            icon="i-lucide-triangle-alert"
            role="alert"
            :title="t('editor.newTheme.prompt.noSource')"
            :actions="[{ label: t('editor.common.retry'), color: 'neutral', variant: 'outline', onClick: () => { void readSource() } }]"
          />
          <details class="w-full">
            <summary class="cursor-pointer text-sm text-muted">
              {{ t('editor.newTheme.prompt.show') }}
            </summary>
            <UTextarea
              :model-value="prompt"
              readonly
              :rows="12"
              dir="ltr"
              lang="en"
              :aria-label="t('editor.newTheme.prompt.show')"
              class="mt-2 w-full"
              :ui="{ base: 'font-mono text-xs' }"
            />
          </details>
        </li>
        <li class="grid justify-items-start gap-3">
          <p>{{ model.listed && picture ? t('editor.newTheme.prompt.picture') : t('editor.newTheme.prompt.screenshots') }}</p>
          <UButton
            v-if="model.listed && picture"
            icon="i-lucide-image"
            color="neutral"
            variant="outline"
            @click="copyPicture(pictureOfModel(), t('editor.newTheme.pictureCopied'))"
          >
            {{ t('editor.newTheme.prompt.copyPicture') }}
          </UButton>
        </li>
        <li class="grid justify-items-start gap-3">
          <p>{{ t('editor.newTheme.prompt.back') }}</p>
          <UButton
            trailing-icon="i-lucide-arrow-right"
            :ui="{ trailingIcon: 'rtl:rotate-180' }"
            color="neutral"
            variant="outline"
            @click="step = 'answer'"
          >
            {{ t('editor.newTheme.prompt.haveAnswer') }}
          </UButton>
        </li>
      </ol>
      <figure
        v-if="picture"
        class="max-w-sm"
      >
        <img
          :src="picture"
          alt=""
          width="480"
          height="360"
          class="aspect-[4/3] w-full rounded-sm border border-default object-cover object-top"
        >
        <figcaption class="mt-2 text-sm text-muted">
          {{ model.name }}
          <template v-if="model.address">
            ·
            <ULink
              :to="model.address"
              target="_blank"
              class="underline"
            >{{ t('editor.newTheme.prompt.original') }}</ULink>
          </template>
        </figcaption>
      </figure>
    </div>

    <!-- 3: bring the answer back -->
    <div
      v-else-if="step === 'answer'"
      class="grid max-w-3xl gap-4"
    >
      <UFormField
        :label="t('editor.newTheme.answer.label')"
        :help="t('editor.newTheme.answer.help')"
      >
        <UTextarea
          v-model="answer"
          :rows="12"
          dir="ltr"
          spellcheck="false"
          class="w-full"
          :ui="{ base: 'font-mono text-xs' }"
        />
      </UFormField>
      <div
        role="status"
        class="empty:-mb-4"
      >
        <p
          v-if="checking"
          class="text-muted"
        >
          {{ t('editor.newTheme.answer.checking') }}
        </p>
        <UAlert
          v-else-if="checked"
          :color="!checked.attempt ? 'error' : checked.problems.length ? 'warning' : 'success'"
          variant="subtle"
          :icon="checked.problems.length ? 'i-lucide-triangle-alert' : 'i-lucide-check'"
          :title="t(!checked.attempt ? 'editor.newTheme.answer.unusable' : checked.problems.length ? 'editor.newTheme.answer.flaws' : 'editor.newTheme.answer.good')"
        >
          <template
            v-if="checked.problems.length"
            #description
          >
            <ThemeProblems :problems="checked.problems" />
          </template>
        </UAlert>
      </div>
      <div class="flex flex-wrap gap-3">
        <UButton
          v-if="checked?.attempt && !checking"
          icon="i-lucide-eye"
          @click="look"
        >
          {{ t('editor.newTheme.answer.look') }}
        </UButton>
        <UButton
          v-if="checked?.problems.length && !checking"
          icon="i-lucide-copy"
          :color="checked.attempt ? 'neutral' : 'primary'"
          :variant="checked.attempt ? 'outline' : 'solid'"
          @click="copyText(repairMessage(checked.problems), t('editor.newTheme.copied'))"
        >
          {{ t('editor.newTheme.answer.copyProblems') }}
        </UButton>
      </div>
    </div>

    <!-- 4 and 5 share the preview: the picture of the theme is taken from it. -->
    <div
      v-else-if="attempt"
      class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]"
    >
      <section
        class="flex h-[70vh] min-h-96 min-w-0 flex-col overflow-hidden rounded-lg border border-default bg-elevated"
        :aria-label="t('editor.common.preview')"
      >
        <div class="flex flex-wrap items-center gap-2 border-b border-default bg-default px-3 py-2">
          <UFieldGroup size="xs">
            <UButton
              v-for="entry in views"
              :key="entry.value"
              color="neutral"
              :variant="view === entry.value ? 'solid' : 'outline'"
              :aria-pressed="view === entry.value"
              :disabled="saving"
              @click="view = entry.value"
            >
              {{ entry.label }}
            </UButton>
          </UFieldGroup>
          <UFieldGroup
            size="xs"
            class="ms-auto"
          >
            <UButton
              v-for="device in DEVICES"
              :key="device.key"
              color="neutral"
              :icon="device.icon"
              :variant="width === device.width ? 'solid' : 'outline'"
              :aria-pressed="width === device.width"
              :aria-label="t(`editor.preview.devices.${device.key}`)"
              :disabled="saving"
              @click="width = device.width"
            />
          </UFieldGroup>
        </div>
        <UAlert
          v-if="previewFailed"
          color="error"
          variant="subtle"
          icon="i-lucide-triangle-alert"
          role="alert"
          class="m-3 w-auto"
          :title="t('editor.newTheme.preview.failed')"
          :description="previewFailed"
        />
        <ThemePreviewFrame
          ref="frame"
          class="min-h-0 flex-1"
          :theme="attempt.theme"
          :fonts="attempt.fonts"
          :view="view"
          :width="width"
          @shown="shown"
        />
      </section>

      <div
        v-if="step === 'preview'"
        class="grid gap-5"
      >
        <UButton
          block
          trailing-icon="i-lucide-arrow-right"
          :ui="{ trailingIcon: 'rtl:rotate-180' }"
          :disabled="Boolean(previewFailed)"
          @click="step = 'save'"
        >
          {{ t('editor.newTheme.preview.keep') }}
        </UButton>

        <div
          v-if="attempts.length > 1"
          class="grid gap-2"
          role="group"
          :aria-label="t('editor.newTheme.preview.attempts')"
        >
          <span class="text-sm font-medium">{{ t('editor.newTheme.preview.attempts') }}</span>
          <div class="flex flex-wrap gap-2">
            <UButton
              v-for="entry in attempts"
              :key="entry.id"
              size="xs"
              color="neutral"
              :variant="entry === attempt ? 'solid' : 'outline'"
              :aria-pressed="entry === attempt"
              @click="attempt = entry"
            >
              {{ t('editor.newTheme.preview.attempt', { number: entry.id }) }}
            </UButton>
          </div>
        </div>

        <div
          v-if="attempt.theme.notes"
          class="text-sm"
        >
          <span class="font-medium">{{ t('editor.newTheme.preview.notes') }}</span>
          <p
            dir="auto"
            class="mt-1 text-muted"
          >
            {{ attempt.theme.notes }}
          </p>
        </div>

        <UAlert
          v-if="attempt.problems.length"
          color="warning"
          variant="subtle"
          icon="i-lucide-triangle-alert"
          :title="t('editor.newTheme.answer.flaws')"
        >
          <template #description>
            <ThemeProblems :problems="attempt.problems" />
          </template>
        </UAlert>

        <div class="grid gap-3 border-t border-default pt-5">
          <UFormField
            :label="t('editor.newTheme.preview.wishes')"
            :help="t('editor.newTheme.preview.wishesHelp')"
          >
            <UTextarea
              v-model="wishes"
              :rows="4"
              autoresize
              class="w-full"
            />
          </UFormField>
          <UButton
            block
            color="neutral"
            variant="outline"
            icon="i-lucide-copy"
            @click="copyWishes()"
          >
            {{ t('editor.newTheme.preview.copyWishes') }}
          </UButton>
          <UButton
            block
            color="neutral"
            variant="outline"
            icon="i-lucide-image"
            @click="copyPicture(drawn(), t('editor.newTheme.pictureCopied'))"
          >
            {{ t('editor.newTheme.preview.copyPicture') }}
          </UButton>
          <UButton
            block
            color="neutral"
            variant="outline"
            icon="i-lucide-clipboard-paste"
            @click="pasteNext"
          >
            {{ t('editor.newTheme.preview.pasteNext') }}
          </UButton>
          <UButton
            block
            size="sm"
            color="neutral"
            variant="ghost"
            @click="copyWishes(true)"
          >
            {{ t('editor.newTheme.preview.newConversation') }}
          </UButton>
        </div>
      </div>

      <form
        v-else
        class="grid gap-5"
        @submit.prevent="save"
      >
        <UFormField
          :label="t('editor.newTheme.save.name')"
          :error="nameProblem || undefined"
        >
          <UInput
            v-model="title"
            maxlength="60"
            :disabled="saving"
            class="w-full"
          />
        </UFormField>
        <UCheckbox
          v-model="use"
          :disabled="saving"
          :label="t('editor.newTheme.save.use')"
          :description="t('editor.newTheme.save.useHelp')"
        />
        <UButton
          type="submit"
          block
          icon="i-lucide-save"
          :loading="saving"
          :disabled="(!store.canSave.value && !demo) || !name || Boolean(nameProblem) || Boolean(previewFailed)"
        >
          {{ t(use ? 'editor.newTheme.save.saveAndUse' : 'editor.newTheme.save.save') }}
        </UButton>
        <p
          v-if="readOnlyHint && !demo"
          class="text-sm text-muted"
        >
          {{ readOnlyHint }}
        </p>
      </form>
    </div>
  </AdminPanel>
</template>
