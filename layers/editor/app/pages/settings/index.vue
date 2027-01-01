<script setup lang="ts">
// What the blog is called, where it lives and what every page shows.
definePageMeta({ layout: 'admin' })

const { t } = useI18n()
const title = computed(() => `${t('editor.common.settings')} › ${t('editor.settings.general')}`)
const paginations = computed(() => (['numbers', 'more'] as const).map(value => ({ value, label: t(`editor.settings.fields.pagination_${value}`) })))
useSeoMeta({ title: () => t('editor.pageTitle', { title: title.value }), robots: 'noindex' })
</script>

<template>
  <SettingsScreen
    v-slot="{ draft, mainDirection }"
    :title="title"
    :fields="['title', 'tagline', 'url', 'headerImage', 'icon', 'shareImage', 'postsPerPage', 'pagination', 'postImageWidth', 'footer']"
  >
    <UFormField
      name="title"
      :label="t('editor.settings.fields.title')"
      required
    >
      <UInput
        v-model="draft.title"
        :dir="mainDirection"
        class="w-full"
      />
    </UFormField>

    <UFormField
      name="tagline"
      :label="t('editor.settings.fields.tagline')"
      :help="t('editor.settings.fields.taglineHelp')"
    >
      <UInput
        v-model="draft.tagline"
        :dir="mainDirection"
        class="w-full"
      />
    </UFormField>

    <UFormField
      name="url"
      :label="t('editor.settings.fields.url')"
      :help="t('editor.settings.fields.urlHelp')"
    >
      <UInput
        v-model="draft.url"
        dir="ltr"
        type="url"
        placeholder="https://example.org"
        spellcheck="false"
        class="w-full"
      />
    </UFormField>

    <UFormField
      name="headerImage"
      :label="t('editor.settings.fields.headerImage')"
    >
      <MediaField v-model="draft.headerImage" />
    </UFormField>

    <UFormField
      name="icon"
      :label="t('editor.settings.fields.siteIcon')"
      :help="t('editor.settings.fields.siteIconHelp')"
    >
      <MediaField v-model="draft.icon" />
    </UFormField>

    <UFormField
      name="shareImage"
      :label="t('editor.settings.fields.shareImage')"
      :help="t('editor.settings.fields.shareImageHelp')"
    >
      <MediaField v-model="draft.shareImage" />
    </UFormField>

    <UFormField
      name="postsPerPage"
      :label="t('editor.settings.fields.postsPerPage')"
      :help="t('editor.settings.fields.postsPerPageHelp')"
      required
    >
      <UInputNumber
        v-model="draft.postsPerPage"
        :min="1"
        :step="1"
        class="w-32"
      />
    </UFormField>

    <UFormField
      name="pagination"
      :label="t('editor.settings.fields.pagination')"
      :help="t('editor.settings.fields.paginationHelp')"
    >
      <URadioGroup
        v-model="draft.pagination"
        :aria-label="t('editor.settings.fields.pagination')"
        :items="paginations"
      />
    </UFormField>

    <UFormField
      name="postImageWidth"
      :label="t('editor.settings.fields.postImageWidth')"
      :help="t('editor.settings.fields.postImageWidthHelp')"
    >
      <div class="flex items-center gap-2">
        <PixelInput
          v-model="draft.postImageWidth"
          :placeholder="t('editor.settings.fields.postImageWidthTheme')"
          class="w-32"
        />
        <span class="text-muted">px</span>
      </div>
    </UFormField>

    <UFormField
      name="footer"
      :label="t('editor.settings.fields.footer')"
      :help="t('editor.settings.fields.footerHelp')"
    >
      <UInput
        v-model="draft.footer"
        :dir="mainDirection"
        class="w-full"
      />
    </UFormField>
  </SettingsScreen>
</template>
