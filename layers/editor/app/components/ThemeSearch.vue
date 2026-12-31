<script setup lang="ts">
// Step 1 of the theme assistant: a theme to follow, from the directory of
// WordPress or named by hand.
import type { ButtonProps } from '@nuxt/ui'

const { assistant } = defineProps<{
  assistant: ThemeAssistant
}>()
const emit = defineEmits<{
  chosen: []
}>()

const { t } = useI18n()
const language = useInterfaceLanguage()
const { words, found, pages, page, searching, searchFailed, search, pictureOf, model, choose, describe } = assistant

// Back from a later step the list is still there.
if (!found.value.length) void search()

const installs = (count: number) => new Intl.NumberFormat(language.value, { notation: 'compact' }).format(count)

function pick(theme: WordpressTheme) {
  choose(theme)
  emit('chosen')
}

const name = ref(model.value && !model.value.listed ? model.value.name : '')
const address = ref(model.value && !model.value.listed ? model.value.address ?? '' : '')
function pickByHand() {
  if (!name.value.trim()) return
  describe(name.value, address.value)
  emit('chosen')
}

// The skill that comes with the package, for a coding agent in the repository of the blog.
const SKILL = 'skills/port-wordpress-theme/SKILL.md'
const { copyText } = useClipboardCopy()
const agentActions = computed<ButtonProps[]>(() => [
  {
    label: t('editor.newTheme.agent.copy'),
    icon: 'i-lucide-copy',
    color: 'neutral',
    variant: 'outline',
    onClick: () => { void copyText(t('editor.newTheme.agent.order', { skill: `node_modules/nuxt-gitpress/${SKILL}` }), t('editor.newTheme.copied')) }
  },
  {
    label: t('editor.newTheme.agent.view'),
    trailingIcon: 'i-lucide-external-link',
    color: 'neutral',
    variant: 'link',
    to: `https://github.com/gklauda2/nuxt-gitpress/blob/main/${SKILL}`,
    target: '_blank'
  }
])

// Pictures that do not come leave an empty space instead of a broken one.
const without = ref(new Set<string>())
</script>

<template>
  <div class="grid gap-6">
    <!-- Whoever has a coding agent gets further with it than with a chat. -->
    <UAlert
      color="neutral"
      variant="subtle"
      icon="i-lucide-bot"
      class="max-w-3xl"
      :title="t('editor.newTheme.agent.title')"
      :description="t('editor.newTheme.agent.text')"
      :actions="agentActions"
    />

    <p class="max-w-3xl text-muted">
      {{ t('editor.newTheme.find.help') }}
    </p>

    <form
      role="search"
      class="flex max-w-xl gap-2"
      @submit.prevent="search()"
    >
      <UInput
        v-model="words"
        type="search"
        icon="i-lucide-search"
        :placeholder="t('editor.newTheme.find.placeholder')"
        :aria-label="t('editor.newTheme.find.label')"
        class="min-w-0 flex-1"
      />
      <UButton
        type="submit"
        :loading="searching"
      >
        {{ t('editor.newTheme.find.search') }}
      </UButton>
    </form>

    <UAlert
      v-if="searchFailed"
      color="error"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      role="alert"
      class="max-w-3xl"
      :title="t('editor.newTheme.find.failed')"
    />
    <p
      v-else-if="!searching && !found.length"
      role="status"
    >
      {{ t('editor.newTheme.find.nothing') }}
    </p>

    <p
      class="sr-only"
      role="status"
    >
      {{ !searching && found.length ? `${t('editor.newTheme.find.results')}: ${found.length}` : '' }}
    </p>
    <ul
      class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
      :aria-busy="searching"
      :aria-label="t('editor.newTheme.find.results')"
    >
      <template v-if="searching && !found.length">
        <li
          v-for="index in 8"
          :key="index"
          aria-hidden="true"
        >
          <USkeleton class="aspect-[4/3] w-full" />
          <USkeleton class="mt-3 h-5 w-1/2" />
        </li>
      </template>
      <li
        v-for="theme in found"
        :key="theme.slug"
      >
        <button
          type="button"
          class="block w-full cursor-pointer rounded-lg border border-default p-3 text-start outline-primary hover:border-accented hover:bg-elevated/50 focus-visible:outline-2"
          :class="model?.listed?.slug === theme.slug ? 'ring-2 ring-primary' : ''"
          @click="pick(theme)"
        >
          <img
            v-if="theme.picture && !without.has(theme.slug)"
            :src="pictureOf(theme)"
            alt=""
            width="480"
            height="360"
            loading="lazy"
            class="aspect-[4/3] w-full rounded-sm border border-default object-cover object-top"
            @error="without.add(theme.slug)"
          >
          <span
            v-else
            class="flex aspect-[4/3] w-full items-center justify-center rounded-sm border border-default bg-elevated text-muted"
            aria-hidden="true"
          >
            <UIcon
              name="i-lucide-image-off"
              class="size-6"
            />
          </span>
          <span class="mt-2 block truncate font-medium text-highlighted">{{ theme.name }}</span>
          <span
            v-if="theme.installs"
            class="block text-sm text-muted"
          >{{ t('editor.newTheme.find.installs', { count: installs(theme.installs) }) }}</span>
        </button>
      </li>
    </ul>

    <div
      v-if="found.length && page < pages"
      class="flex justify-center"
    >
      <UButton
        color="neutral"
        variant="outline"
        :loading="searching"
        @click="search(true)"
      >
        {{ t('editor.newTheme.find.more') }}
      </UButton>
    </div>

    <form
      class="grid max-w-xl gap-4 border-t border-default pt-6"
      aria-labelledby="theme-by-hand"
      @submit.prevent="pickByHand"
    >
      <div>
        <h3
          id="theme-by-hand"
          class="font-semibold text-highlighted"
        >
          {{ t('editor.newTheme.find.byHand') }}
        </h3>
        <p class="mt-1 text-sm text-muted">
          {{ t('editor.newTheme.find.byHandHelp') }}
        </p>
      </div>
      <UFormField :label="t('editor.newTheme.find.name')">
        <UInput
          v-model="name"
          maxlength="80"
          class="w-full"
        />
      </UFormField>
      <UFormField
        :label="t('editor.newTheme.find.address')"
        :help="t('editor.newTheme.find.addressHelp')"
      >
        <UInput
          v-model="address"
          type="url"
          dir="ltr"
          placeholder="https://"
          class="w-full"
        />
      </UFormField>
      <div>
        <UButton
          type="submit"
          color="neutral"
          variant="outline"
          :disabled="!name.trim()"
        >
          {{ t('editor.newTheme.next') }}
        </UButton>
      </div>
    </form>
  </div>
</template>
