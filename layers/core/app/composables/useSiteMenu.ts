import type { NavigationMenuItem } from '@nuxt/ui'

/** The entries of the menu from the settings, in the language of the page. */
export async function useSiteMenu() {
  const inSite = useSitePath()
  const settings = await useBlogSettings()

  return computed<NavigationMenuItem[]>(() =>
    (settings.value.menu ?? []).map(item => ({ label: item.label, to: inSite(sitePath(item.to)), exact: true }))
  )
}
