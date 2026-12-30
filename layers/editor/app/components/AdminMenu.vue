<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'
import { useMediaQuery } from '@vueuse/core'

// The side menu of the administration: the areas, below them the way to the
// blog and the account. Collapses to icons; on narrow screens it is a
// slide-over that the button in the header of every screen opens.
const collapsed = defineModel<boolean>('collapsed', { required: true })

const route = useRoute()
const { t } = useI18n()
const { rights } = usePublishRights()
const publicAddress = await usePublicAddress()
const { themes, editor } = useRuntimeConfig().public as { themes: ThemeChoice[], editor: { softwareVersion?: string } }

// Posts and pages each have a list and an editor screen under different paths.
function isActive(...prefixes: string[]): boolean {
  const path = route.path.replace(/\/$/, '')
  return prefixes.some(prefix => path === prefix || path.startsWith(`${prefix}/`))
}

// Collapsed, the menu hides the labels: the name for screen readers then
// comes from `aria-label`, the one for the eye from the tooltip.
function entry(label: string, icon: string, to: string, active: boolean): NavigationMenuItem {
  return { label, icon, to, active, 'aria-label': label }
}

// Only the areas have icons, as in WordPress: that tells them from their screens.
function screen(label: string, to: string, active: boolean): NavigationMenuItem {
  return { label, to, active, 'aria-label': label }
}

// An area with screens of its own is a link to the first of them. As in
// WordPress they show only below the area one is in, so the menu stays short.
interface Area { name: string, label: string, icon: string, screens: NavigationMenuItem[] }
const groups = computed<Area[]>(() => [
  {
    name: 'posts',
    label: t('editor.common.posts'),
    icon: 'i-lucide-file-text',
    screens: [
      screen(t('editor.common.allPosts'), '/', route.path.replace(/\/$/, '') === '' || isActive('/post')),
      screen(t('editor.common.categories'), '/categories', isActive('/categories'))
    ]
  },
  {
    name: 'design',
    label: t('editor.common.design'),
    icon: 'i-lucide-paintbrush',
    screens: [
      // Only where there is a choice: a blog with one theme has nothing to pick.
      ...(themes.length > 1 ? [screen(t('editor.common.themes'), '/themes', isActive('/themes'))] : []),
      screen(t('editor.settings.menu.title'), '/menu', isActive('/menu')),
      screen(t('editor.common.sidebar'), '/sidebar', isActive('/sidebar'))
    ]
  },
  {
    name: 'settings',
    label: t('editor.common.settings'),
    icon: 'i-lucide-settings',
    screens: [
      screen(t('editor.settings.general'), '/settings', route.path.replace(/\/$/, '') === '/settings'),
      screen(t('editor.settings.languages.title'), '/settings/languages', isActive('/settings/languages')),
      screen(t('editor.settings.channels.title'), '/settings/channels', isActive('/settings/channels')),
      // Only where the host makes a difference between the owner and the others.
      ...(rights.value?.limited ? [screen(t('editor.publishing.title'), '/settings/publishing', isActive('/settings/publishing'))] : [])
    ]
  },
  {
    name: 'tools',
    label: t('editor.common.tools'),
    icon: 'i-lucide-wrench',
    screens: [
      screen(t('editor.import.title'), '/import', isActive('/import')),
      screen(t('editor.backup.title'), '/backup', isActive('/backup'))
    ]
  }
])

// The slide-over of narrow screens closes with every choice: there the
// screens of all areas are in sight at once.
const wide = useMediaQuery('(min-width: 1024px)')
const opened = computed(() => groups.value.filter(({ screens }) => !wide.value || screens.some(({ active }) => active)).map(({ name }) => name))

// Collapsed, only the areas are left, as in WordPress: the screens of one stand
// in a small window beside its icon. The mouse opens it by pointing. A key or a
// finger cannot point: there the window opens with the first screen, by the
// same press.
const flyout = ref<string>()
let byPointing = false
let pointedAt: string | undefined
let closing: ReturnType<typeof setTimeout> | undefined

// Closing waits a moment, so that the mouse gets across the gap to the window.
function stayOpen() {
  clearTimeout(closing)
}
function closeSoon() {
  stayOpen()
  closing = setTimeout(() => {
    if (byPointing) flyout.value = undefined
  }, 250)
}
function point(event: PointerEvent) {
  if (!collapsed.value || event.pointerType !== 'mouse') return
  const area = event.type === 'pointerleave' ? undefined : (event.target as Element).closest<HTMLElement>('[data-area]')?.dataset.area
  if (area === pointedAt) return
  pointedAt = area
  if (!area) return closeSoon()
  stayOpen()
  byPointing = true
  flyout.value = area
}
onBeforeUnmount(stayOpen)

// Expanding takes the windows away without closing them: the next time the menu
// collapses, one would stand open by itself, and pointing at its area do nothing.
watch(collapsed, () => {
  stayOpen()
  flyout.value = undefined
  pointedAt = undefined
  byPointing = false
})

function flyoutFor({ name, label }: Area): NavigationMenuItem['popover'] {
  // Pointing moves no focus, neither into the window nor back: somebody may be
  // writing.
  const keepFocus = (event: Event) => {
    if (byPointing) event.preventDefault()
  }
  return {
    'mode': 'click',
    'open': flyout.value === name,
    'onUpdate:open': (open: boolean) => {
      if (open) byPointing = false
      flyout.value = open ? name : undefined
    },
    'content': {
      'side': 'right',
      'align': 'start',
      'aria-label': label,
      'onPointerenter': stayOpen,
      'onPointerleave': closeSoon,
      'onOpenAutoFocus': keepFocus,
      'onCloseAutoFocus': keepFocus
    }
  } as NavigationMenuItem['popover']
}

function areasFor(narrow: boolean): NavigationMenuItem[] {
  const [posts, ...others] = groups.value.map((group) => {
    const { name, label, icon, screens } = group
    const inside = screens.some(({ active }) => active)
    const area = { ...entry(label, icon, String(screens[0]!.to), narrow && inside), value: name }
    if (narrow) {
      return {
        ...area,
        'data-area': name,
        // Nuxt UI says this of a link, but not of one with a window.
        'aria-current': inside ? 'true' as const : undefined,
        'popover': flyoutFor(group),
        'ui': { childLabel: 'text-sm font-bold text-highlighted' },
        'children': screens.map(screen => ({
          ...screen,
          class: screen.active ? 'text-primary' : undefined,
          onSelect: () => {
            flyout.value = undefined
          }
        }))
      }
    }
    // The area one is in lies open, and its first screen has an entry of its
    // own: it is the heading of its screens and nothing to click.
    return {
      ...area,
      children: screens,
      ...(inside ? { disabled: true, class: 'cursor-default font-bold text-highlighted opacity-100', ui: { linkLeadingIcon: 'text-highlighted' } } : {})
    }
  })
  return [
    posts!,
    entry(t('editor.common.mediaLibrary'), 'i-lucide-images', '/media', isActive('/media')),
    entry(t('editor.common.pages'), 'i-lucide-files', '/pages', isActive('/pages', '/page')),
    ...others,
    entry(t('editor.changelog.title'), 'i-lucide-megaphone', '/changelog', isActive('/changelog'))
  ]
}

// The way to the blog: the public site, which is another instance.
const links = computed<NavigationMenuItem[]>(() => {
  const blog = publicAddress('/')
  return blog
    ? [{
        'label': t('editor.menu.viewBlog'),
        'icon': 'i-lucide-external-link',
        'to': blog,
        'target': '_blank',
        'aria-label': t('editor.menu.viewBlogNewTab')
      }]
    : []
})
</script>

<template>
  <UDashboardSidebar
    v-model:collapsed="collapsed"
    collapsible
    :default-size="16"
    :collapsed-size="4"
    :menu="{ title: t('editor.menu.label'), description: t('editor.menu.description') }"
    :ui="{ footer: 'flex-col items-stretch border-t border-default' }"
  >
    <template #header="{ collapsed: narrow }">
      <!-- The name of the software and the version that runs; the menu itself
           is named for screen readers by its label. Collapsed, there is only
           room for the button that brings it all back. -->
      <template v-if="!narrow">
        <GitpressLogo class="size-6 shrink-0" />
        <span class="truncate font-semibold text-highlighted"><span class="font-normal text-muted">nuxt-</span>gitpress</span>
        <UBadge
          v-if="editor.softwareVersion"
          color="neutral"
          variant="subtle"
          size="sm"
          class="shrink-0 rounded-full tabular-nums"
        >
          {{ editor.softwareVersion }}
        </UBadge>
      </template>
      <UDashboardSidebarCollapse :class="narrow ? 'mx-auto' : 'ms-auto'" />
    </template>

    <template #default="{ collapsed: narrow }">
      <UNavigationMenu
        :items="areasFor(Boolean(narrow))"
        :model-value="opened"
        :collapsed="narrow"
        orientation="vertical"
        tooltip
        :ui="{ linkTrailing: 'hidden' }"
        :aria-label="t('editor.menu.label')"
        @pointerover="point"
        @pointerleave="point"
      />
    </template>

    <template #footer="{ collapsed: narrow }">
      <UNavigationMenu
        :items="links"
        :collapsed="narrow"
        orientation="vertical"
        tooltip
        :external-icon="false"
        :aria-label="t('editor.menu.linksLabel')"
      />
      <EditorAccount :collapsed="narrow" />
    </template>
  </UDashboardSidebar>
</template>
