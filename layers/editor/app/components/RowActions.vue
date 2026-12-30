<script setup lang="ts">
// The actions of a row in the post and page tables: Edit, View, Delete.
// Icon buttons, so every one carries a name that says which row it acts on.
defineProps<{
  // Title of the post or page.
  name: string
  editTo: string
  // Address on the public site; opens in a new tab. None as long as the
  // settings do not say where the site is published.
  viewTo?: string
  // Why deleting is not possible; the button is disabled as long as this is set.
  deleteDisabledHint?: string
}>()

const emit = defineEmits<{
  delete: []
}>()

const { t } = useI18n()
</script>

<template>
  <div class="flex items-center gap-0.5 max-md:-ms-1.5 md:justify-end">
    <UTooltip :text="t('editor.common.edit')">
      <UButton
        :to="editTo"
        icon="i-lucide-pencil"
        color="neutral"
        variant="ghost"
        size="sm"
        :aria-label="t('editor.rows.edit', { name })"
      />
    </UTooltip>
    <UTooltip
      v-if="viewTo"
      :text="t('editor.rows.viewHint')"
    >
      <UButton
        :to="viewTo"
        target="_blank"
        icon="i-lucide-external-link"
        color="neutral"
        variant="ghost"
        size="sm"
        :aria-label="t('editor.rows.view', { name })"
      />
    </UTooltip>
    <UTooltip :text="deleteDisabledHint ?? t('editor.common.delete')">
      <!-- The span takes the pointer for the tooltip while the button is disabled. -->
      <span class="inline-flex">
        <UButton
          icon="i-lucide-trash-2"
          color="error"
          variant="ghost"
          size="sm"
          :disabled="Boolean(deleteDisabledHint)"
          :aria-label="t('editor.rows.delete', { name })"
          @click="emit('delete')"
        />
      </span>
    </UTooltip>
  </div>
</template>
