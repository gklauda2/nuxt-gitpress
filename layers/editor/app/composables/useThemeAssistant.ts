import example from '../../assets/theme-example.json?raw'
import template from '../../assets/theme-prompt.md?raw'
import type { Theme, ThemeProblem } from '../../../../theme-format.mjs'
import { checkTheme, readAnswer, serializeTheme, webFonts } from '../../../../theme-format.mjs'

/** One version the AI has given, with what the check says about it. */
export interface ThemeAttempt {
  id: number
  theme: Theme
  problems: ThemeProblem[]
  // Its web fonts, as a stylesheet for the preview.
  fonts: string
}

/** What the check makes of the text in the field. */
export interface CheckedAnswer {
  problems: ThemeProblem[]
  // Missing if there is nothing to be shown.
  attempt?: ThemeAttempt
}

/**
 * The way to a new theme with an AI of one's own choice: a theme to follow,
 * the prompt for it, and the answers, each checked. Everything stays in this
 * window; the messages are carried to the AI and back by the user.
 */
export function useThemeAssistant() {
  const base = useRuntimeConfig().app.baseURL
  const language = useInterfaceLanguage()

  // --- the search ------------------------------------------------------------
  const words = ref('')
  const found = shallowRef<WordpressTheme[]>([])
  const pages = ref(0)
  const page = ref(0)
  const searching = ref(false)
  const searchFailed = ref(false)
  let searches = 0
  // What is in the list: "more" goes on with it, whatever the field says by now.
  let listed = ''

  async function search(more = false) {
    const id = ++searches
    if (!more) listed = words.value.trim()
    searching.value = true
    searchFailed.value = false
    try {
      const next = more ? page.value + 1 : 1
      const answer = await $fetch<{ themes: WordpressTheme[], pages: number }>(`${base}api/themes/search`, { query: { q: listed, page: next } })
      if (id !== searches) return
      found.value = more ? [...found.value, ...answer.themes.filter(theme => !found.value.some(({ slug }) => slug === theme.slug))] : answer.themes
      page.value = next
      pages.value = answer.pages
    } catch {
      if (id === searches) searchFailed.value = true
    } finally {
      if (id === searches) searching.value = false
    }
  }

  function pictureOf(theme: WordpressTheme, full = false): string {
    if (!theme.picture) return ''
    const query = new URLSearchParams({ slug: theme.slug, version: theme.version, file: theme.picture, ...(full ? { full: '1' } : {}) })
    return `${base}api/themes/picture?${query}`
  }

  // --- the theme to follow -----------------------------------------------------
  const model = shallowRef<ThemeModel>()
  const readingSource = ref(false)
  const sourceFailed = ref(false)

  async function readSource() {
    const chosen = model.value
    if (!chosen?.listed) return
    readingSource.value = true
    sourceFailed.value = false
    try {
      const source = await $fetch<ThemeSource>(`${base}api/themes/source`, { query: { slug: chosen.listed.slug } })
      if (model.value === chosen) model.value = { ...chosen, source }
    } catch {
      if (model.value === chosen) sourceFailed.value = true
    } finally {
      if (model.value?.name === chosen.name) readingSource.value = false
    }
  }

  function choose(theme: WordpressTheme) {
    if (model.value?.listed?.slug === theme.slug) return
    model.value = { name: theme.name, listed: theme, address: `https://wp-themes.com/${theme.slug}/` }
    void readSource()
  }

  function describe(name: string, address: string) {
    readingSource.value = false
    sourceFailed.value = false
    model.value = { name: name.trim(), address: /^https?:\/\/\S+$/i.test(address.trim()) ? address.trim() : undefined }
  }

  // The notes of the AI are for the user, so they are in their language.
  const languageName = computed(() => new Intl.DisplayNames(['en'], { type: 'language' }).of(language.value) ?? 'English')
  const prompt = computed(() => model.value ? themePrompt(template, example, model.value, languageName.value) : '')

  // --- the answers -------------------------------------------------------------
  const answer = ref('')
  const checking = ref(false)
  const checked = shallowRef<CheckedAnswer>()
  const attempts = shallowRef<ThemeAttempt[]>([])
  const attempt = shallowRef<ThemeAttempt>()
  let checks = 0

  async function fontsOf(theme: Theme): Promise<{ css: string, problems: ThemeProblem[] }> {
    const family = webFonts(theme)
    if (!family.length) return { css: '', problems: [] }
    try {
      const { css, missing } = await $fetch<{ css: string, missing: string[] }>(`${base}api/themes/fonts`, { query: { family, weight: theme.fonts.weights } })
      return { css, problems: missing.map(name => ({ kind: 'font', stop: false, text: `fonts: "${name}" is not one of Google Fonts, take the closest one that is` })) }
    } catch {
      // The preview then uses the next font of the list.
      return { css: '', problems: [] }
    }
  }

  async function check() {
    const id = ++checks
    if (!answer.value.trim()) {
      checked.value = undefined
      checking.value = false
      return
    }
    checking.value = true
    let result: CheckedAnswer
    try {
      result = await checkAnswer(answer.value)
    } catch (error) {
      result = { problems: [{ kind: 'unreadable', stop: true, text: `The answer cannot be read: ${error instanceof Error ? error.message : String(error)}` }] }
    }
    if (id !== checks) return
    checked.value = result
    checking.value = false
  }
  async function checkAnswer(text: string): Promise<CheckedAnswer> {
    const { theme, problems } = checkTheme(readAnswer(text))
    let result: CheckedAnswer = { problems }
    if (theme) {
      const [classes, fonts] = await Promise.all([
        // Not worth failing for: the preview shows what a missing class does.
        import('../utils/themeCompiler').then(({ findUnknownClasses }) => findUnknownClasses(theme)).catch(() => []),
        fontsOf(theme)
      ])
      const all = [...problems, ...classes, ...fonts.problems]
      result = { problems: all, attempt: all.some(({ stop }) => stop) ? undefined : { id: attempts.value.length + 1, theme, problems: all, fonts: fonts.css } }
    }
    return result
  }
  watch(answer, () => {
    // At once what the text says; what takes time follows in the same run.
    void check()
  })

  /** Takes the checked answer as the next version; one that is there already is only chosen again. */
  function accept() {
    const next = checked.value?.attempt
    if (!next) return
    const text = serializeTheme(next.theme)
    const same = attempts.value.find(entry => serializeTheme(entry.theme) === text)
    if (!same) attempts.value = [...attempts.value, next]
    attempt.value = same ?? next
    answer.value = ''
  }

  return {
    words, found, pages, page, searching, searchFailed, search, pictureOf,
    model, readingSource, sourceFailed, readSource, choose, describe, prompt,
    answer, checking, checked, attempts, attempt, accept
  }
}

export type ThemeAssistant = ReturnType<typeof useThemeAssistant>
