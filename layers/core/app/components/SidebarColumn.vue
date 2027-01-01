<script setup lang="ts">
import type { SidebarCollectionItem } from '@nuxt/content'
import { languageFolder } from '../../../../languages.mjs'

const { blog } = useAppConfig()
const language = useContentLanguage().value

// The sidebar shows this many boxes on narrow screens before
// "Show more" unfolds the rest. The search does not count: on narrow screens
// it is in the menu (`MenuSearch`).
const MOBILE_VISIBLE_BOXES = 3

// Fields the boxes need. The raw text (`rawbody`) is left out on purpose: it
// exists only for the editor.
const PUBLIC_FIELDS = ['id', 'stem', 'kind', 'order', 'visible', 'heading', 'url', 'body'] as const

// Each language has its own boxes, in its folder.
const { data: boxes } = await useAsyncData(`sidebar-${language}`, async () =>
  await queryCollection('sidebar').where('stem', 'LIKE', `${languageFolder(language, 'sidebar')}/%`).where('visible', '=', true).order('order', 'ASC').select(...PUBLIC_FIELDS).all() as SidebarCollectionItem[]
)

// The links to the other languages have nothing to show in a blog with one.
const shown = computed(() => (boxes.value ?? []).filter(box => isMultilingual || box.kind !== 'languages'))

const expanded = ref(false)
const foldable = computed(() => shown.value.filter(box => box.kind !== 'search'))
const notOnNarrow = (box: SidebarCollectionItem) => box.kind === 'search' || (!expanded.value && foldable.value.indexOf(box) >= MOBILE_VISIBLE_BOXES)
</script>

<template>
  <aside :aria-label="$t('sidebar.label')">
    <SidebarBox
      v-for="box in shown"
      :key="box.id"
      :box="box"
      :class="{ 'max-md:hidden': notOnNarrow(box) }"
    />

    <button
      v-if="foldable.length > MOBILE_VISIBLE_BOXES && !expanded"
      type="button"
      :class="blog.ui.sidebar.more"
      @click="expanded = true"
    >
      {{ $t('sidebar.showMore') }}
    </button>
  </aside>
</template>
