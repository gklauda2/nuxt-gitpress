<script setup lang="ts">
import { addressPart } from '../../../../languages.mjs'

// Left column of the post editor: details of the post and the text, visual or
// as source. "Featured" and "pinned" are not here but in the header of the
// screen, next to Save.
const draft = defineModel<PostDraft>({ required: true })

const props = defineProps<{
  isNew: boolean
  // The post in another language than the main one: the date is that of the
  // main language, because the file name is what makes them one post. The
  // slug field then names the post in the address of this language only.
  linked?: boolean
  // The field that keeps the post from being saved; the message appears at it.
  problem?: DraftProblem
}>()

defineSlots<{
  // Between the details and the text.
  default?: () => unknown
}>()

const { t } = useI18n()
// Texts of the blog run in the direction of their language, not of the interface.
const { direction } = useEditingLanguage()

// For a new post the slug follows the title until it is changed by hand.
// After the first save it is fixed: it is part of the file name and of the
// public address.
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

// A field with an objection must be visible: the section opens for it.
const detailsOpen = ref(props.isNew)
watch(() => props.problem, (problem) => {
  if (problem) detailsOpen.value = true
})

// What can be chosen is only asked for once the fields are on show.
const { categories, tags, loading, failed, load } = useTermOptions(detailsOpen)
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
        <span class="flex min-w-0 items-center gap-3">
          {{ t('editor.post.fields.section') }}
          <!-- The thumbnail is not part of the text; without it here, one would look for it there. -->
          <span
            v-if="draft.image && !detailsOpen"
            class="flex items-center gap-1.5 text-xs font-normal text-muted"
          >
            <img
              :key="draft.image"
              :src="draft.image"
              alt=""
              class="h-6 w-auto max-w-12 rounded-sm object-cover"
            >
            {{ t('editor.post.fields.image') }}
          </span>
        </span>
      </UButton>

      <template #content>
        <div class="grid gap-3 px-4 pb-4 sm:grid-cols-2">
          <UFormField
            :label="t('editor.post.fields.title')"
            :error="problem === 'title' ? t('editor.post.problems.title') : undefined"
            required
            class="sm:col-span-2"
          >
            <UInput
              v-model="draft.title"
              :dir="direction"
              class="w-full"
            />
          </UFormField>

          <UFormField
            :label="t('editor.post.fields.date')"
            :error="problem === 'date' ? t('editor.post.problems.date') : undefined"
            required
          >
            <UInput
              v-model="draft.date"
              type="date"
              :disabled="linked"
              class="w-full"
            />
          </UFormField>

          <UFormField
            :label="t('editor.post.fields.slug')"
            :hint="postPath({ postId: draft.postId, slug: draft.addressSlug, stem: postFileStem({ date: draft.date, slug: draft.slug || '…' }) })"
            :ui="{ hint: '[direction:ltr]' }"
            :error="problem === 'slug' ? t(slugByHand ? 'editor.post.fields.slugByHand' : 'editor.post.problems.slug') : undefined"
            :help="linked ? t('editor.languages.linkedHelp') : slugByHand ? t('editor.post.fields.slugByHand') : undefined"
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
            :help="t('editor.post.fields.descriptionHelp')"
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

          <TermField
            v-model="draft.categories"
            :label="t('editor.post.fields.categories')"
            :options="categories"
            :loading="loading"
            :failed="failed"
            @retry="load"
          />

          <TermField
            v-model="draft.tags"
            :label="t('editor.post.fields.tags')"
            :options="tags"
            :loading="loading"
            :failed="failed"
            @retry="load"
          />

          <UFormField
            :label="t('editor.post.fields.image')"
            :help="t('editor.post.fields.imageHelp')"
            class="sm:col-span-2"
          >
            <MediaField v-model="draft.image" />
          </UFormField>

          <!-- Only a featured post has a use for the slider image. -->
          <UFormField
            v-if="draft.featured"
            :label="t('editor.post.fields.featuredImage')"
            :help="t('editor.post.fields.featuredImageHelp')"
            class="sm:col-span-2"
          >
            <MediaField v-model="draft.featuredImage" />
          </UFormField>
        </div>
      </template>
    </UCollapsible>

    <slot />

    <MarkdownField
      v-model="draft.markdown"
      excerpt-marker
    />
  </section>
</template>
