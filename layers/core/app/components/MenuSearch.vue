<script setup lang="ts">
import type { SidebarCollectionItem } from '@nuxt/content'

// The search in the menu of a small screen, above its entries: the sidebar
// with its box for it follows the whole text there. Only where the blog has
// that box. The sidebar of the page has loaded the boxes already, and the menu
// is made when a reader opens it.
const { blog } = useAppConfig()
const { data: boxes } = useNuxtData<SidebarCollectionItem[]>(`sidebar-${useContentLanguage().value}`)
const wanted = computed(() => boxes.value?.some(box => box.kind === 'search'))
</script>

<template>
  <div
    v-if="wanted"
    :class="blog.ui.menuSearch"
  >
    <UContentSearchButton
      :collapsed="false"
      :label="$t('search.placeholder')"
      :kbds="[]"
      class="w-full"
    />
  </div>
</template>
