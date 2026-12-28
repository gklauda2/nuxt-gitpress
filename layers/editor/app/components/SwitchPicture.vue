<script setup lang="ts">
const { t } = useI18n()
</script>

<template>
  <GithubPicture :description="t('editor.login.setup.picture')">
    <div class="flex items-start gap-2 rounded-md p-2 outline-2 outline-error">
      <span class="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-xs bg-info text-inverted">
        <UIcon
          name="i-lucide-check"
          class="size-3"
        />
      </span>
      <span>
        <strong class="block font-semibold">Enable Device Flow</strong>
        <span class="text-muted">Allow this GitHub App to authorize users via the Device Flow.</span>
      </span>
    </div>
    <!-- More of the page lies between the two. -->
    <div class="border-y border-dashed border-accented py-1 text-center text-muted">
      ⋮
    </div>
    <span class="inline-block rounded-md bg-[#1f883d] px-4 py-1.5 font-semibold text-white">Save changes</span>
  </GithubPicture>
</template>
