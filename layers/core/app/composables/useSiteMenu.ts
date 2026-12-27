import type { NavigationMenuItem } from '@nuxt/ui'

/** The entries of the menu from the settings, in the language of the page. */
export async function useSiteMenu() {
  const inSite = useSitePath()
  const settings = await useBlogSettings()

  return computed<NavigationMenuItem[]>(() =>
    (settings.value.menu ?? []).map((item) => {
      const to = inSite(sitePath(item.to))
      // The address is complete: its language and its closing slash are set
      // above. Left to the link it would lose the slash, and the address of a
      // file (`/uploads/a.pdf`) would get a language in front and lead nowhere.
      return { label: item.label, to, exact: true, locale: false as const, external: isFilePath(to) || undefined }
    })
  )
}
