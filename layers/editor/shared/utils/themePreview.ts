import type { Theme } from '../../../../theme-format.mjs'

// Messages between the theme assistant and the preview in its iframe. Both
// live on the same origin; the receivers check the sender anyway.

export const THEME_PREVIEW_READY = 'theme-preview-ready'
export const THEME_PREVIEW_SHOW = 'theme-preview-show'
export const THEME_PREVIEW_SHOWN = 'theme-preview-shown'
export const THEME_PREVIEW_DRAW = 'theme-preview-draw'
export const THEME_PREVIEW_DRAWN = 'theme-preview-drawn'

/** For stylesheets that are to have no effect in the preview. */
export const SILENCED = 'not all'

/** The pages of the blog the preview can show. */
export type ThemeView = 'home' | 'post' | 'page'

export type ThemePreviewOrder
  // `run` counts the themes shown, so that an answer can be matched to one.
  = | { type: typeof THEME_PREVIEW_SHOW, run: number, theme: Theme, fonts: string, view: ThemeView }
    | { type: typeof THEME_PREVIEW_DRAW, id: number, format: 'image/webp' | 'image/png', width: number }

export type ThemePreviewReport
  = | { type: typeof THEME_PREVIEW_READY }
    | { type: typeof THEME_PREVIEW_SHOWN, run: number, view: ThemeView, measures: string, failed?: string }
    // Without a picture the browser could not draw one.
    | { type: typeof THEME_PREVIEW_DRAWN, id: number, picture?: Blob }

const typeOf = (data: unknown) => (data as { type?: unknown } | null)?.type

export function isThemePreviewOrder(data: unknown): data is ThemePreviewOrder {
  const type = typeOf(data)
  return type === THEME_PREVIEW_SHOW || type === THEME_PREVIEW_DRAW
}

export function isThemePreviewReport(data: unknown): data is ThemePreviewReport {
  const type = typeOf(data)
  return type === THEME_PREVIEW_READY || type === THEME_PREVIEW_SHOWN || type === THEME_PREVIEW_DRAWN
}
