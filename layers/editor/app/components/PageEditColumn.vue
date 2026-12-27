<script setup lang="ts">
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

const { t } = useI18n()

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
  if (!slugEdited.value) draft.value.slug = termSlug(title)
})
watch(() => props.isNew, (isNew) => {
  if (!isNew) slugEdited.value = true
})

const slugError = computed(() => {
  if (props.problem === 'slug') return t('editor.page.problems.slug')
  if (props.problem === 'reserved') return t('editor.page.problems.reserved', { slug: draft.value.slug })
  if (props.problem === 'taken') return t('editor.page.problems.taken')
  return undefined
})
</script>

<template>
  <section
    class="min-h-0 min-w-0 flex-1 overflow-y-auto"
    :aria-label="t('editor.common.edit')"
  >
    <div class="grid gap-3 border-b border-default px-4 py-4 sm:grid-cols-2">
      <UFormField
        :label="t('editor.post.fields.title')"
        :error="problem === 'title' ? t('editor.post.problems.title') : undefined"
        required
      >
        <UInput
          v-model="draft.title"
          class="w-full"
        />
      </UFormField>

      <UFormField
        :label="t('editor.post.fields.slug')"
        :hint="`/${draft.addressSlug || draft.slug || '…'}`"
        :help="linked ? t('editor.languages.linkedHelp') : isNew ? undefined : t('editor.page.slugHelp')"
        :error="slugError"
        :required="!linked"
      >
        <UInput
          v-model="slugField"
          :placeholder="linked ? draft.slug : undefined"
          class="w-full"
          @update:model-value="slugEdited = true"
        />
      </UFormField>

      <UFormField
        :label="t('editor.post.fields.description')"
        class="sm:col-span-2"
      >
        <UTextarea
          v-model="draft.description"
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

    <MarkdownField v-model="draft.markdown" />
  </section>
</template>
