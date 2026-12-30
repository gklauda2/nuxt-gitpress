<script setup lang="ts">
const { blog } = useAppConfig()
defineProps<{
  channels: { label: string, icon: string, to: string }[]
}>()
</script>

<template>
  <ul :class="blog.ui.channels.root">
    <li
      v-for="channel in channels"
      :key="channel.to"
    >
      <a
        :href="channel.to"
        :aria-label="channel.label"
        :title="channel.label"
        :rel="isFilePath(channel.to) ? undefined : 'noopener me'"
        :class="blog.ui.channels.link"
      >
        <UIcon
          :name="channel.icon"
          :class="blog.ui.channels.icon"
        />
      </a>
    </li>
  </ul>
</template>
