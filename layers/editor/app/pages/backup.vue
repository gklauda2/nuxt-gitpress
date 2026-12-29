<script setup lang="ts">
// A copy of the blog on one's own computer, in case the access to GitHub is lost.
definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const toast = useToast()
const { configured, signedIn } = useEditorSession()
const pending = ref(false)

async function download() {
  pending.value = true
  try {
    const { address } = await $fetch('/api/backup', { method: 'POST' })
    // A download: the page stays.
    window.location.assign(address)
  } catch {
    toast.add({ title: t('editor.backup.failed'), color: 'error', icon: 'i-lucide-triangle-alert' })
  } finally {
    pending.value = false
  }
}

useSeoMeta({ title: () => t('editor.pageTitle', { title: t('editor.backup.title') }), robots: 'noindex' })
</script>

<template>
  <AdminPanel :title="t('editor.backup.title')">
    <div class="grid max-w-3xl gap-3">
      <p class="text-muted">
        {{ t('editor.backup.help') }}
      </p>
      <div>
        <UButton
          icon="i-lucide-download"
          color="neutral"
          variant="outline"
          :loading="pending"
          :disabled="!configured || !signedIn"
          @click="download"
        >
          {{ t('editor.backup.button') }}
        </UButton>
      </div>
    </div>
  </AdminPanel>
</template>
