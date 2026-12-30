<script setup lang="ts">
// Runs in the iframe of the theme assistant and shows the blog in a theme that
// exists nowhere yet. The assistant sends the theme as a message; its
// stylesheet is made here, in the browser, from the classes the page uses.
import coreConfig from '../../../../core/app/app.config'
import type { Theme } from '../../../../../theme-format.mjs'
import { themeConfig } from '../../../../../theme-format.mjs'

definePageMeta({ layout: false, colorMode: 'light' })
useHead({ htmlAttrs: { 'data-blog-preview': '' } })

const { t, locale, setLocale } = useI18n()
const editing = useEditingLanguage()
if (editing.code && editing.code !== locale.value) await setLocale(editing.code as typeof locale.value)
useMediaFallback()

const settings = await useBlogSettings()
const { blog } = useAppConfig()

// Names the classes to be found in the page; more come with a menu that opens.
const names = new Set<string>()
function collect(root: ParentNode & { classList?: DOMTokenList }) {
  root.classList?.forEach(name => names.add(name))
  for (const element of root.querySelectorAll('[class]')) element.classList.forEach(name => names.add(name))
}

const sheet = document.createElement('style')
const fontSheet = document.createElement('style')
let toCss: ((names: Iterable<string>) => string) | undefined
let styled = 0
function restyle() {
  if (!toCss || styled === names.size) return
  sheet.textContent = toCss(names)
  styled = names.size
}

// The stylesheets of the administration would get in the way. Not switched off
// by `disabled`: a file that comes with a later part of the page has to load,
// or that part waits for it for ever.
function silenceOthers() {
  for (const other of document.head.querySelectorAll<HTMLLinkElement | HTMLStyleElement>('link[rel="stylesheet"], style[data-vite-dev-id]')) {
    if (other.media !== SILENCED) other.media = SILENCED
  }
}

const observer = new MutationObserver((changes) => {
  for (const change of changes) {
    if (change.type === 'attributes') (change.target as Element).classList.forEach(name => names.add(name))
    else for (const node of change.addedNodes) if (node instanceof Element) collect(node)
  }
  if (!toCss) return
  silenceOthers()
  restyle()
})

/** The theme as the build would merge it with what the core brings. */
function useTheme(theme: Theme) {
  const { ui, ...rest } = themeConfig(theme)
  const parts: Record<string, unknown> = { ...coreConfig.blog.ui }
  for (const [part, given] of Object.entries(ui)) {
    parts[part] = typeof given === 'string' ? given : { ...(parts[part] as object), ...(given as object) }
  }
  Object.assign(blog, coreConfig.blog, rest, { ui: parts })
}

// The menu marks the page the reader is on.
const inSite = useSitePath()
const address = ref('')
provide(SHOWN_ADDRESS, address)

const shown = shallowRef<{ run: number, view: ThemeView }>()
let wanted = 0
let current = ''

function report(message: ThemePreviewReport) {
  window.parent.postMessage(message, window.location.origin)
}

async function show({ run, theme, fonts, view }: Extract<ThemePreviewOrder, { type: typeof THEME_PREVIEW_SHOW }>) {
  wanted = run
  try {
    const key = JSON.stringify(theme)
    if (key !== current) {
      const { compileTheme } = await import('../../utils/themeCompiler')
      const compiled = await compileTheme(theme)
      // A newer order has come in meanwhile.
      if (wanted !== run) return
      current = key
      toCss = compiled
      styled = 0
      fontSheet.textContent = fonts
      useTheme(theme)
      collect(document.documentElement)
      silenceOthers()
      restyle()
    }
    address.value = view === 'home' ? inSite('/') : ''
    shown.value = { run, view }
  } catch (error) {
    if (wanted === run) report({ type: THEME_PREVIEW_SHOWN, run, view, measures: '', failed: error instanceof Error ? error.message : String(error) })
  }
}

/** The page is in place with everything it loads. */
async function onResolved() {
  const { run, view } = shown.value ?? {}
  if (run === undefined || view === undefined) return
  window.scrollTo(0, 0)
  // Not by the frames of the browser: it draws none while the window is hidden.
  await new Promise(resolve => setTimeout(resolve, 60))
  await Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 3000))])
  if (wanted !== run) return
  report({ type: THEME_PREVIEW_SHOWN, run, view, measures: measurePage(settings.value.title, settings.value.tagline) })
}

async function draw(id: number, type: string, width: number) {
  const { drawPage } = await import('../../utils/themePicture')
  const picture = await drawPage(width, type).catch(() => undefined)
  report({ type: THEME_PREVIEW_DRAWN, id, picture })
}

function onMessage(event: MessageEvent) {
  if (event.origin !== window.location.origin || event.source !== window.parent || !isThemePreviewOrder(event.data)) return
  if (event.data.type === THEME_PREVIEW_SHOW) void show(event.data)
  else void draw(event.data.id, event.data.format, event.data.width)
}

// For looking at only: a click on a link would lead away, a form nowhere.
function blockNavigation(event: Event) {
  if (event.type === 'submit' || (event.target instanceof Element && event.target.closest('a'))) {
    event.preventDefault()
    event.stopPropagation()
  }
}

onMounted(() => {
  document.head.append(fontSheet, sheet)
  observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
  window.addEventListener('message', onMessage)
  document.addEventListener('click', blockNavigation, true)
  document.addEventListener('submit', blockNavigation, true)
  report({ type: THEME_PREVIEW_READY })
})
onBeforeUnmount(() => {
  observer.disconnect()
  window.removeEventListener('message', onMessage)
  document.removeEventListener('click', blockNavigation, true)
  document.removeEventListener('submit', blockNavigation, true)
})

useSeoMeta({ title: () => t('editor.common.preview'), robots: 'noindex' })
</script>

<template>
  <div>
    <!-- What was there before stays until the new page is complete. -->
    <Suspense
      v-if="shown"
      @resolve="onResolved"
    >
      <NuxtLayout
        :key="shown.run"
        name="default"
      >
        <PostListPage
          v-if="shown.view === 'home'"
          :page="1"
        />
        <ThemeSamplePage
          v-else
          :view="shown.view"
          @found="address = $event"
        />
      </NuxtLayout>
    </Suspense>
  </div>
</template>
