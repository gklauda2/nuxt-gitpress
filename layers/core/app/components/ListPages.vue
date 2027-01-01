<script setup lang="ts">
// What stands below a list of posts: the numbers of its pages between
// "Previous" and "Next", or one button that adds the next page to the list
// (`pagination` in the settings). Both are real links, so that every page is
// built statically and is found without scripts.
//
// On a small screen the numbers give way to "3 / 12" in the place of the
// current one: that fits beside the two words in every theme, however many
// pages there are.
const { blog } = useAppConfig()

const props = defineProps<{
  // The page shown; in a list that grows, the last one that was added.
  page: number
  // The page the list starts with.
  firstPage: number
  count: number
  pageTo: (page: number) => string
  // One button instead of the numbers.
  grows?: boolean
  loading?: boolean
}>()

const emit = defineEmits<{ more: [event: MouseEvent] }>()

// Handed over as a route, not as text: the buttons would rewrite a text
// into the language of the page and drop its closing slash.
const pageLink = (page: number) => ({ path: props.pageTo(page) })

const numbers = computed(() => pageNumbers(props.page, props.count))

// A click that asks for a new tab or window gets it.
function onMore(event: MouseEvent) {
  if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  emit('more', event)
}

// Large enough for a finger.
const TOUCH = 'max-sm:min-h-11 max-sm:min-w-11 max-sm:justify-center'
// One row in every language: on the narrowest screens the arrows make room for
// the words, and a word still too long is cut off.
const WORD = 'max-w-full max-sm:px-2.5'
const ARROW = 'rtl:rotate-180 max-[22rem]:hidden'
</script>

<template>
  <nav
    :aria-label="$t('list.pages')"
    data-slot="root"
    :class="blog.ui.list.pagination"
  >
    <ul
      data-slot="list"
      :class="[blog.ui.pages.list || 'flex flex-wrap items-center justify-center gap-1', 'max-w-full min-w-0 max-sm:flex-nowrap']"
    >
      <li
        v-if="firstPage > 1"
        data-slot="previous"
        class="min-w-0"
      >
        <UButton
          :to="pageLink((grows ? firstPage : page) - 1)"
          rel="prev"
          size="xs"
          color="neutral"
          variant="outline"
          icon="i-lucide-chevron-left"
          :ui="{ leadingIcon: ARROW }"
          :label="$t('list.previous')"
          :class="[TOUCH, WORD, blog.ui.pages.item, blog.ui.pages.previous]"
        />
      </li>

      <!-- The listener of the button itself would come after that of the link. -->
      <li
        v-if="grows && page < count"
        data-slot="more"
        @click.capture="onMore"
      >
        <UButton
          :to="pageLink(page + 1)"
          rel="next"
          color="neutral"
          variant="outline"
          :aria-busy="loading || undefined"
          :class="[TOUCH, 'aria-busy:opacity-60', blog.ui.pages.more]"
        >
          {{ $t('list.loadMore') }}
        </UButton>
      </li>

      <template v-if="!grows">
        <li
          v-for="(number, index) in numbers"
          :key="index"
          :data-slot="number ? 'number' : 'gap'"
          :class="number === page ? 'shrink-0' : 'max-sm:hidden'"
        >
          <span
            v-if="!number"
            :class="blog.ui.pages.gap || 'px-1 text-sm'"
          >…</span>
          <UButton
            v-else
            :to="pageLink(number)"
            :aria-label="$t('list.pageTitle', { page: number === page ? `${number} / ${count}` : number })"
            data-slot="item"
            :data-selected="number === page || undefined"
            :aria-current="number === page ? 'page' : undefined"
            size="xs"
            color="neutral"
            :variant="number === page ? 'solid' : 'outline'"
            square
            :class="['min-w-7 justify-center tabular-nums', TOUCH, 'max-sm:px-3', blog.ui.pages.item, number === page && blog.ui.pages.current]"
          >
            {{ number }}<span
              v-if="number === page"
              class="sm:hidden"
            >/ {{ count }}</span>
          </UButton>
        </li>

        <li
          v-if="page < count"
          data-slot="next"
          class="min-w-0"
        >
          <UButton
            :to="pageLink(page + 1)"
            rel="next"
            size="xs"
            color="neutral"
            variant="outline"
            trailing-icon="i-lucide-chevron-right"
            :ui="{ trailingIcon: ARROW }"
            :label="$t('list.next')"
            :class="[TOUCH, WORD, blog.ui.pages.item, blog.ui.pages.next]"
          />
        </li>
      </template>
    </ul>
  </nav>
</template>
