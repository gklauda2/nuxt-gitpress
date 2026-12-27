/** A theme as the settings offer it. */
export interface ThemeChoice {
  // Name of its folder, the value of `theme:` in the settings; empty for the
  // theme the configuration of the blog names.
  name: string
  // The name as shown; empty for the blog's own, which the form names.
  label: string
  // Address of its picture; empty if it has none.
  preview: string
}
