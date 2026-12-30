<script setup lang="ts">
// Who may publish. The owner of the project decides it, everyone else sees
// what holds. The server checks it once more (server/api/publishing.put.ts).
import type { PublishRights } from '../../shared/utils/publishRights'

const props = defineProps<{
  title: string
  loaded: PublishRights
}>()

const { t } = useI18n()
const toast = useToast()
const blogText = useBlogText()
const { write, afterSaving } = usePublishRights()

const rights = ref(props.loaded)
const chosen = ref<'owner' | 'everyone'>(props.loaded.everyone ? 'everyone' : 'owner')
const dirty = computed(() => (chosen.value === 'everyone') !== rights.value.everyone)
const saving = ref(false)

const items = computed(() => [
  {
    value: 'owner',
    label: rights.value.isOwner ? t('editor.publishing.onlyMe') : t('editor.publishing.onlyName', { owner: rights.value.owner }),
    description: t('editor.publishing.onlyMeHelp')
  },
  { value: 'everyone', label: t('editor.publishing.everyone'), description: t('editor.publishing.everyoneHelp') }
])

async function save() {
  if (!dirty.value || saving.value) return
  saving.value = true
  try {
    rights.value = await write({ everyone: chosen.value === 'everyone', message: blogText('editor.commit.publishingChanged') })
    toast.add({ id: 'saved', title: t('editor.post.saved'), description: afterSaving(), color: 'success', icon: 'i-lucide-check' })
  } catch (error) {
    toast.add({
      title: t('editor.post.notSaved'),
      description: error instanceof Error ? error.message : t('editor.common.unknownError'),
      color: 'error',
      icon: 'i-lucide-triangle-alert',
      duration: 0
    })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AdminPanel :title="title">
    <template
      v-if="rights.isOwner"
      #actions
    >
      <UButton
        icon="i-lucide-save"
        size="sm"
        :loading="saving"
        :disabled="!dirty"
        @click="save"
      >
        {{ t('editor.common.save') }}
      </UButton>
    </template>

    <div class="grid max-w-3xl gap-6">
      <p class="text-muted">
        {{ t('editor.publishing.limit') }}
      </p>

      <URadioGroup
        v-model="chosen"
        :legend="t('editor.publishing.question')"
        :items="items"
        :disabled="!rights.isOwner"
        variant="card"
      />

      <UAlert
        v-if="chosen === 'everyone'"
        color="warning"
        variant="subtle"
        icon="i-lucide-triangle-alert"
        :title="rights.isOwner ? t('editor.publishing.warning') : t('editor.publishing.warningName', { owner: rights.owner })"
        :description="t('editor.publishing.warningHelp')"
      />

      <p
        v-if="!rights.isOwner"
        class="text-muted"
      >
        {{ t('editor.publishing.readOnly', { owner: rights.owner }) }}
      </p>
    </div>
  </AdminPanel>
</template>
