<script setup lang="ts">
import { useLocalStorage } from '@vueuse/core'
import { addedLanguages } from '#build/blog-languages.mjs'
import { administrationLanguages } from '../../../../languages.mjs'

// Images that the site does not serve yet come from the repository in the editor.
useMediaFallback()

const route = useRoute()
const { t, locale, localeCodes, setLocale } = useI18n()

// The sign-in page stands alone; everything else gets the menu.
const hasMenu = computed(() => route.path.replace(/\/$/, '') !== '/login')

const { signedIn } = useEditorSession()
const { check: checkSoftware } = useSoftwareUpdate()

// What the sign-in has found: the access of a new blog could not be saved to
// it, or everyone can read the key of the access.
const toast = useToast()
if (import.meta.client) {
  onMounted(() => {
    const found = route.query.setup
    if (found === 'unfinished') toast.add({ title: t('editor.login.setup.unfinished'), color: 'warning', icon: 'i-lucide-triangle-alert', duration: 0 })
    if (found === 'public') toast.add({ title: t('editor.login.public.title'), description: t('editor.login.public.text'), color: 'error', icon: 'i-lucide-triangle-alert', duration: 0 })
  })
}

// The screens for a post or a page need the width for their two columns: the
// menu starts collapsed to icons there, every time one is opened. Everywhere
// else it is as the browser last left it.
const isEditorScreen = computed(() => /^\/(?:post|page)\//.test(route.path))
const preferredCollapsed = useLocalStorage('blog-admin-menu-collapsed', false)
const editorCollapsed = ref(true)
watch(() => route.path, () => {
  editorCollapsed.value = true
})
const collapsed = computed({
  get: () => isEditorScreen.value ? editorCollapsed.value : preferredCollapsed.value,
  set: (value) => {
    if (isEditorScreen.value) editorCollapsed.value = value
    else preferredCollapsed.value = value
  }
})

// The editor speaks the language of the browser: the first of its languages
// that there are texts for. The blog itself keeps the language the site
// configured (the default locale), so this happens here and not globally:
// only the pages of the editor use this layout. The preview in the iframe is a
// document of its own with the blog's layout and never gets here. Nothing is
// stored; every load of the editor decides anew.
if (import.meta.client) {
  // The language of the blog may be one the administration does not speak.
  const spoken = administrationLanguages(localeCodes.value, addedLanguages)
  const wanted = matchBrowserLocale(navigator.languages, spoken) ?? (spoken.includes(locale.value) ? undefined : 'en')
  if (wanted && wanted !== locale.value) await setLocale(wanted)
}

// Whoever is signed in learns when the software has moved on. Last, so that the
// notice is in the language chosen above.
if (import.meta.client) {
  const stop = watch(signedIn, (value) => {
    if (!value) return
    void checkSoftware()
    nextTick(() => stop())
  }, { immediate: true })
}
</script>

<template>
  <!-- The group remembers nothing itself (`persistent`): the collapsed state
       is kept above, because it differs between the kinds of screens. -->
  <UDashboardGroup
    v-if="hasMenu"
    unit="rem"
    :persistent="false"
    class="font-sans text-sm text-default"
  >
    <AdminMenu v-model:collapsed="collapsed" />
    <slot />
    <AdminSearch />
    <PublishStatus />
    <SoftwareNews />
    <!-- The live region for what `useAnnouncer` says: where a moved box or
         row landed, that an entry was added or removed. Toasts announce
         themselves. -->
    <NuxtAnnouncer />
  </UDashboardGroup>

  <main
    v-else
    class="min-h-screen bg-default font-sans text-sm text-default"
    :aria-label="t('editor.login.title')"
  >
    <slot />
  </main>
</template>
