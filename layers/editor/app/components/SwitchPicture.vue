<script setup lang="ts">
// What to look for at GitHub, whose pages are in English for everyone. Drawn,
// so that it can be read at every size.
const { t } = useI18n()
</script>

<template>
  <div
    role="img"
    :aria-label="t('editor.login.setup.picture')"
    class="space-y-4 rounded-lg border border-[#d0d7de] bg-white p-4 text-sm text-[#1f2328]"
  >
    <div class="flex items-start gap-2 rounded-md p-2 outline-2 outline-offset-2 outline-[#cf222e]">
      <span class="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-xs bg-[#0969da] text-white">
        <UIcon
          name="i-lucide-check"
          class="size-3"
        />
      </span>
      <span lang="en">
        <strong class="block font-semibold">Enable Device Flow</strong>
        <span class="text-[#59636e]">Allow this GitHub App to authorize users via the Device Flow.</span>
      </span>
    </div>
    <!-- More of the page lies between the two. -->
    <div class="border-y border-dashed border-[#d0d7de] py-1 text-center text-[#59636e]">
      ⋮
    </div>
    <span
      lang="en"
      class="inline-block rounded-md bg-[#1f883d] px-4 py-1.5 font-semibold text-white"
    >Save changes</span>
  </div>
</template>
