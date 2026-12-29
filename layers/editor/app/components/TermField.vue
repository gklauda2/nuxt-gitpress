<script setup lang="ts">
// Categories or tags of a post: chosen from those the blog has. Typing narrows
// the choice; what the blog does not have yet can be added as it was typed.
const terms = defineModel<string[]>({ required: true })

const props = defineProps<{
  label: string
  options: TermOption[]
  loading?: boolean
  // The options could not be loaded; typing a name still works.
  failed?: boolean
}>()

const emit = defineEmits<{ retry: [] }>()

const { t } = useI18n()
// Texts of the blog run in the direction of their language, not of the interface.
const { direction } = useEditingLanguage()

// A blog can have thousands of tags: more than this nobody looks through.
const LIMIT = 100

const search = ref('')
// What the post has already stands in the field and is taken away there. In
// the list, Enter on it would remove it instead of adding it.
const available = computed(() => {
  const chosen = new Set(terms.value.map(termSlug))
  return props.options.filter(option => !chosen.has(termSlug(option.name)))
})
const matches = computed(() => matchingTerms(available.value, search.value, LIMIT))
const optionOf = computed(() => new Map(matches.value.map(option => [option.name, option])))
// While the options are on their way nobody knows what is new.
const isNew = computed(() => !props.loading && isNewTerm(props.options, terms.value, search.value))
// The indentation is that of the tree. A search tears it apart, and so does a
// parent that was chosen and left the list: then the parent is named instead.
function showsParent(name: string) {
  const parent = optionOf.value.get(name)?.parent
  return !!parent && (!!search.value || !optionOf.value.has(parent))
}
const chosenAlready = computed(() => {
  const slug = termSlug(search.value)
  return slug ? terms.value.find(term => termSlug(term) === slug) : undefined
})

const field = useTemplateRef<HTMLElement>('field')

async function add(name: string) {
  terms.value = [...terms.value, name.trim()]
  search.value = ''
  // The clicked entry disappears and would take the focus with it.
  await nextTick()
  field.value?.querySelector('input')?.focus()
}

// The list highlights its first entry by itself. Without a search, Enter only
// takes an entry somebody went to with the arrow keys; pressed once too often
// it would add a term nobody asked for.
let moved = false
watch([search, terms], () => {
  moved = false
})
function onKeydown(event: KeyboardEvent) {
  if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) moved = true
  if (event.key === 'Enter' && !event.isComposing && !search.value.trim() && !moved) {
    event.preventDefault()
    event.stopPropagation()
  }
}
</script>

<template>
  <UFormField :label="label">
    <div
      ref="field"
      class="w-full"
      @keydown.capture="onKeydown"
      @focusout="moved = false"
    >
      <UInputMenu
        v-model="terms"
        v-model:search-term="search"
        :items="matches.map(option => option.name)"
        multiple
        ignore-filter
        open-on-click
        :create-item="isNew ? 'always' : false"
        :loading="loading"
        :dir="direction"
        :placeholder="t('editor.post.fields.termsPlaceholder')"
        class="w-full"
        @create="add"
        @update:open="open => { if (!open) moved = false }"
      >
        <template #tags-item-text="{ item }">
          {{ item }}
        </template>
        <template #item-label="{ item }">
          <!-- Screen readers always hear the parent. -->
          <span :style="search || showsParent(item) ? undefined : { paddingInlineStart: `${optionOf.get(item)?.depth ?? 0}rem` }">
            <bdi>{{ item }}</bdi>
            <span
              v-if="optionOf.get(item)?.parent"
              :class="showsParent(item) ? 'ms-2 text-muted' : 'sr-only'"
            ><bdi>{{ optionOf.get(item)?.parent }}</bdi></span>
          </span>
        </template>
        <template #create-item-label="{ item }">
          {{ t('editor.post.fields.termCreate', { name: item.trim() }) }}
        </template>
        <template
          v-if="chosenAlready"
          #empty
        >
          {{ t('editor.post.fields.termChosen', { name: chosenAlready }) }}
        </template>
      </UInputMenu>
    </div>

    <template
      v-if="failed"
      #help
    >
      {{ t('editor.post.fields.termsFailed') }}
      <UButton
        variant="link"
        size="xs"
        class="p-0"
        @click="emit('retry')"
      >
        {{ t('editor.common.retry') }}
      </UButton>
    </template>
  </UFormField>
</template>
