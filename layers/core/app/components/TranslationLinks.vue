<script setup lang="ts">
// Below a post or a page: the same text in the other languages it exists in.
const { blog } = useAppConfig()
const { t } = useI18n()
const links = useLanguageLinks()
const { remember } = useLanguageChoice()
const same = computed(() => links.value.filter(link => link.same))
</script>

<template>
  <p
    v-if="same.length"
    :class="blog.ui.language.also"
  >
    {{ t('language.also') }}
    <template
      v-for="(link, at) in same"
      :key="link.code"
    >
      <!-- The wbr is for the Japanese separator, which has no space: without it the line cannot break. -->
      <template v-if="at">{{ t('list.separator') }}<wbr></template>
      <NuxtLink
        :to="link.to"
        :lang="link.code"
        :hreflang="link.code"
        dir="auto"
        :class="blog.ui.language.alsoLink"
        @click="remember(link.code)"
      >{{ link.name }}</NuxtLink>
    </template>
  </p>
</template>
