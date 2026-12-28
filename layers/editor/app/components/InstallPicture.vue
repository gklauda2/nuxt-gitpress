<script setup lang="ts">
const { t } = useI18n()
</script>

<template>
  <GithubPicture :description="t('editor.login.setup.installPicture')">
    <div class="flex items-center gap-2 px-2">
      <span class="size-4 shrink-0 rounded-full border border-accented" />
      <span class="text-muted">All repositories</span>
    </div>
    <div class="space-y-3 rounded-md p-2 outline-2 outline-error">
      <div class="flex items-center gap-2">
        <span class="size-4 shrink-0 rounded-full border-5 border-info" />
        <strong class="font-semibold">Only select repositories</strong>
      </div>
      <span class="ms-6 inline-flex items-center gap-2 rounded-md border border-accented px-3 py-1">
        Select repositories
        <UIcon name="i-lucide-chevron-down" />
      </span>
    </div>
    <span class="inline-block rounded-md bg-[#1f883d] px-4 py-1.5 font-semibold text-white">Install</span>
  </GithubPicture>
</template>
