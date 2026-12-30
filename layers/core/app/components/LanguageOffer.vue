<script setup lang="ts">
import { preferredLanguage, textDirection } from '../../../../languages.mjs'

// A reader whose browser asks for another language of the blog is offered
// it, once and on the page they arrive on: the answer is kept in the browser,
// and nobody is sent anywhere without asking. Whoever reads on instead of
// answering has answered. The offer is written in the language it offers.
const { blog } = useAppConfig()
const { t, loadLocaleMessages, locale } = useI18n()
type Locale = typeof locale.value
const own = useLanguageCode()
const links = useLanguageLinks()
const { chosen, remember } = useLanguageChoice()

// Nobody arrives in the preview of a theme.
const preview = inject(SHOWN_ADDRESS, undefined)

const offered = ref<Locale>()
const link = computed(() => links.value.find(entry => entry.code === offered.value))

onMounted(async () => {
  if (preview || chosen()) return
  const wanted = preferredLanguage(navigator.languages ?? [navigator.language], blogLanguages)
  if (!wanted || wanted === own.value) return
  // The texts of the other language are not part of this page.
  await loadLocaleMessages(wanted as Locale)
  offered.value = wanted as Locale
})

// Moving on within the site is staying.
const route = useRoute()
watch(() => route.path, () => {
  if (offered.value) stay()
})

function stay() {
  remember(own.value)
  offered.value = undefined
}

function leave() {
  if (offered.value) remember(offered.value)
  offered.value = undefined
}
</script>

<template>
  <aside
    v-if="offered && link"
    :lang="offered"
    :dir="textDirection(offered)"
    :aria-label="t('language.label', {}, { locale: offered })"
    :class="blog.ui.language.offer"
  >
    <p :class="blog.ui.language.offerText">
      {{ link.same ? t('language.offerPage', { language: link.name }, { locale: offered }) : t('language.offerSite', { language: link.name }, { locale: offered }) }}
    </p>
    <div :class="blog.ui.language.offerActions">
      <!-- The address names its language already: the button must not put
           the language of this page in front of it. -->
      <UButton
        :to="link.to"
        :locale="false"
        color="neutral"
        size="sm"
        @click="leave"
      >
        {{ t('language.change', { language: link.name }, { locale: offered }) }}
      </UButton>
      <UButton
        color="neutral"
        variant="ghost"
        size="sm"
        @click="stay"
      >
        {{ t('language.stay', {}, { locale: offered }) }}
      </UButton>
    </div>
  </aside>
</template>
