<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

// The account at the foot of the menu: as whom the editor works, with the
// picture GitHub has of that account, or that it only reads without a
// repository. It opens a menu with the light or dark look of the
// administration, what is new in the software, and the way out.
const props = defineProps<{
  // In the collapsed menu there is only room for the picture.
  collapsed?: boolean
}>()

const { t } = useI18n()
const { configured, demo, user, signOut } = useEditorSession()
const readOnlyName = computed(() => demo ? t('editor.demo.title') : t('editor.account.readOnly'))
const colorMode = useColorMode()

async function leave() {
  await signOut()
  await navigateTo('/login')
}

const name = computed(() => configured.value ? user.value?.name || user.value?.login || t('editor.account.menu') : readOnlyName.value)

function look(value: 'light' | 'dark' | 'system', label: string, icon: string): DropdownMenuItem {
  return {
    label,
    icon,
    type: 'checkbox',
    checked: colorMode.preference === value,
    onSelect(event: Event) {
      // The menu stays open: the change shows behind it at once.
      event.preventDefault()
      colorMode.preference = value
    }
  }
}

const items = computed<DropdownMenuItem[][]>(() => [
  [{ type: 'label', label: configured.value ? user.value?.login ?? t('editor.account.menu') : readOnlyName.value }],
  [
    look('light', t('editor.account.light'), 'i-lucide-sun'),
    look('dark', t('editor.account.dark'), 'i-lucide-moon'),
    look('system', t('editor.account.system'), 'i-lucide-monitor')
  ],
  [{ label: t('editor.changelog.title'), icon: 'i-lucide-megaphone', to: '/changelog' }],
  ...(configured.value ? [[{ label: t('editor.account.signOut'), icon: 'i-lucide-log-out', onSelect: leave }]] : [])
])
</script>

<template>
  <UDropdownMenu
    :items="items"
    :content="{ align: 'center', collisionPadding: 12 }"
    :ui="{ content: props.collapsed ? 'w-56' : 'w-(--reka-dropdown-menu-trigger-width) min-w-56' }"
  >
    <UButton
      :avatar="configured && user?.avatarUrl ? { src: user.avatarUrl, alt: '' } : undefined"
      :icon="configured ? (user?.avatarUrl ? undefined : 'i-lucide-circle-user') : demo ? 'i-lucide-flask-conical' : 'i-lucide-eye'"
      :label="props.collapsed ? undefined : name"
      :trailing-icon="props.collapsed ? undefined : 'i-lucide-chevrons-up-down'"
      :color="configured ? 'neutral' : demo ? 'info' : 'warning'"
      :variant="configured ? 'ghost' : 'subtle'"
      block
      :square="props.collapsed"
      :aria-label="configured ? t('editor.account.menuOf', { name }) : demo ? t('editor.demo.hint') : t('editor.account.readOnlyHint')"
      class="data-[state=open]:bg-elevated"
      :ui="{ label: 'truncate', trailingIcon: 'ms-auto text-dimmed' }"
    />
  </UDropdownMenu>
</template>
