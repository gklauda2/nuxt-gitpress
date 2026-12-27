<script setup lang="ts">
// The other languages of the blog in the menu of a small screen, below the
// entries of the menu. On a small screen the sidebar with its box of
// languages follows the whole text, so the switch would be out of reach
// there. The entries look like those of the menu; a line sets them apart.
// The menu is made when a reader opens it, so each entry leads to this very
// page where it exists in the language.
const { blog } = useAppConfig()
const { t } = useI18n()
const links = useLanguageLinks()
const { remember } = useLanguageChoice()

const items = computed(() => links.value.map(link => ({
  label: link.name,
  to: link.to,
  lang: link.code,
  hreflang: link.code,
  onSelect: () => remember(link.code)
})))
</script>

<template>
  <div
    v-if="items.length"
    :class="blog.ui.language.menu"
  >
    <UNavigationMenu
      :items="items"
      orientation="vertical"
      variant="link"
      color="neutral"
      :aria-label="t('language.label')"
      :ui="blog.ui.menu"
    />
  </div>
</template>
