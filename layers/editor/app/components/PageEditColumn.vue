<script setup lang="ts">
import { addressPart } from '../../../../languages.mjs'

// Left column of the page editor: the few details a static page has, and its text.
const draft = defineModel<PageDraft>({ required: true })

const props = defineProps<{
  isNew: boolean
  // The page in another language than the main one: the file name is that of
  // the main language, which makes them one page. The slug field then names
  // the page in the address of this language only.
  linked?: boolean
  // What keeps the page from being saved; the message appears at the field.
  problem?: PageDraftProblem
}>()

defineSlots<{
  // Between the details and the text.
  default?: () => unknown
}>()

const { t } = useI18n()
// Texts of the blog run in the direction of their language, not of the interface.
const { direction } = useEditingLanguage()

// For a new page the slug follows the title until it is changed by hand. An
// existing page keeps its slug unless someone changes it on purpose: it is
// the public address, and links to it would break.
const slugEdited = ref(!props.isNew || !!props.linked)
const slugField = computed({
  get: () => (props.linked ? draft.value.addressSlug : draft.value.slug),
  set: (value: string) => {
    if (props.linked) draft.value.addressSlug = value.trim()
    else draft.value.slug = value
  }
})
watch(() => draft.value.title, (title) => {
  if (!slugEdited.value) draft.value.slug = addressPart(title)
})
// A Japanese title, for example, has no letters for an address.
const slugByHand = computed(() => props.isNew && !props.linked && !draft.value.slug && !!draft.value.title.trim() && !addressPart(draft.value.title))
watch(() => props.isNew, (isNew) => {
  if (!isNew) slugEdited.value = true
})

const slugError = computed(() => {
  if (props.problem === 'slug') return t(slugByHand.value ? 'editor.post.fields.slugByHand' : 'editor.page.problems.slug')
  if (props.problem === 'reserved') return t('editor.page.problems.reserved', { slug: draft.value.slug })
  if (props.problem === 'taken') return t('editor.page.problems.taken')
  return undefined
})

// A field with an objection must be visible: the section opens for it.
const detailsOpen = ref(props.isNew)
watch(() => props.problem, (problem) => {
  if (problem) detailsOpen.value = true
})
</script>

<template>
  <section
    class="min-h-0 min-w-0 flex-1 overflow-y-auto"
    :aria-label="t('editor.common.edit')"
  >
    <UCollapsible
      v-model:open="detailsOpen"
      class="border-b border-default"
    >
      <UButton
        color="neutral"
        variant="ghost"
        trailing-icon="i-lucide-chevron-down"
        block
        class="justify-between rounded-none px-4 py-2.5 font-semibold"
      >
        {{ t('editor.page.section') }}
      </UButton>

      <template #content>
        <div class="grid gap-3 px-4 pb-4 sm:grid-cols-2">
          <UFormField
            :label="t('editor.post.fields.title')"
            :error="problem === 'title' ? t('editor.post.problems.title') : undefined"
            required
          >
            <UInput
              v-model="draft.title"
              :dir="direction"
              class="w-full"
            />
          </UFormField>

          <UFormField
            :label="t('editor.post.fields.slug')"
            :hint="`/${draft.addressSlug || draft.slug || '…'}`"
            :ui="{ hint: '[direction:ltr]' }"
            :help="linked ? t('editor.languages.linkedHelp') : slugByHand ? t('editor.post.fields.slugByHand') : isNew ? undefined : t('editor.page.slugHelp')"
            :error="slugError"
            :required="!linked"
          >
            <UInput
              v-model="slugField"
              dir="ltr"
              :placeholder="linked ? draft.slug : undefined"
              class="w-full"
              @update:model-value="slugEdited = true"
            />
          </UFormField>

          <UFormField
            :label="t('editor.post.fields.description')"
            :help="t('editor.page.descriptionHelp')"
            class="sm:col-span-2"
          >
            <UTextarea
              v-model="draft.description"
              :dir="direction"
              :rows="2"
              autoresize
              class="w-full"
            />
          </UFormField>

          <UFormField
            :label="t('editor.post.fields.draft')"
            :help="t('editor.post.fields.draftHelp')"
            class="sm:col-span-2"
          >
            <USwitch v-model="draft.isDraft" />
          </UFormField>
        </div>
      </template>
    </UCollapsible>

    <slot />

    <MarkdownField v-model="draft.markdown" />
  </section>
</template>
