<script setup lang="ts">
// One screen of the settings: a form for some fields of `content/settings.yml`,
// which come from the slot. It reads the file anew when it opens.
const props = defineProps<{
  title: string
  // The entries of the file this screen edits.
  fields: string[]
}>()

defineSlots<{
  default: (props: { draft: SettingsDraft, dirty: boolean, mainDirection: 'ltr' | 'rtl' }) => unknown
}>()

const { t } = useI18n()

const store = useSettingsStore()
const { data, status, error, refresh } = useLazyAsyncData(`admin-settings-${props.fields[0]}`, () => store.loadSettings())
</script>

<template>
  <LoadedScreen
    v-slot="{ loaded }"
    :title="title"
    :data="data"
    :status="status"
    :error="error"
    :failed="t('editor.settings.notLoadable')"
    :retry="refresh"
  >
    <SettingsForm
      v-slot="form"
      :title="title"
      :fields="fields"
      :loaded="loaded"
    >
      <slot v-bind="form" />
    </SettingsForm>
  </LoadedScreen>
</template>
