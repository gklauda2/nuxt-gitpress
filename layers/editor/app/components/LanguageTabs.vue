<script setup lang="ts">
// The languages of the blog as tabs: each leads to the same screen working on
// that language. Shows nothing in a blog with one language.
const props = defineProps<{
  // The languages in which what the screen shows exists. Without it every
  // language counts as there (lists, categories, sidebar).
  existing?: string[]
  // The address of the screen, where it is no longer the one the router
  // knows: a post saved for the first time or under another name changes its
  // address without the router (see `post/[stem].vue`).
  path?: string
  // Why the other languages cannot be opened yet, if they cannot.
  disabledHint?: string
}>()

const { t } = useI18n()
const route = useRoute()
const editing = useEditingLanguage()

const names = new Intl.DisplayNames([useInterfaceLanguage().value], { type: 'language' })
const nameOf = (code: string) => {
  const name = names.of(code) ?? code
  return name.charAt(0).toUpperCase() + name.slice(1)
}

const tabs = computed(() => editing.languages.map((code) => {
  const current = code === editing.code
  const missing = !current && props.existing !== undefined && !props.existing.includes(code)
  return {
    code,
    current,
    missing,
    name: nameOf(code),
    hint: props.disabledHint && !current
      ? props.disabledHint
      : missing ? t('editor.languages.write', { language: nameOf(code) }) : nameOf(code),
    to: { path: props.path ?? route.path, query: editing.queryOf(code) }
  }
}))
</script>

<template>
  <nav
    v-if="editing.multilingual"
    :aria-label="t('editor.languages.label')"
  >
    <UFieldGroup size="sm">
      <UTooltip
        v-for="tab in tabs"
        :key="tab.code"
        :text="tab.hint"
      >
        <UButton
          color="neutral"
          :variant="tab.current ? 'solid' : 'outline'"
          :to="tab.current || disabledHint ? undefined : tab.to"
          :disabled="!tab.current && !!disabledHint"
          :aria-current="tab.current ? 'page' : undefined"
          :aria-label="tab.hint"
          :icon="tab.missing ? 'i-lucide-plus' : undefined"
          :lang="tab.code"
        >
          {{ tab.code.toUpperCase() }}
        </UButton>
      </UTooltip>
    </UFieldGroup>
  </nav>
</template>
