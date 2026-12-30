import type { NavigationMenuItem } from '@nuxt/ui'
import type { InjectionKey, Ref } from 'vue'

/** The address of the page shown, where it is not that of the window: in the preview of a theme. */
export const SHOWN_ADDRESS: InjectionKey<Readonly<Ref<string>>> = Symbol('shown address')

/** The entries of the menu from the settings, in the language of the page. */
export async function useSiteMenu() {
  const inSite = useSitePath()
  const shown = inject(SHOWN_ADDRESS, undefined)
  const settings = await useBlogSettings()

  return computed<NavigationMenuItem[]>(() =>
    (settings.value.menu ?? []).map((item) => {
      const to = inSite(sitePath(item.to))
      // The address is complete: its language and its closing slash are set
      // above. Left to the link it would lose the slash, and the address of a
      // file (`/uploads/a.pdf`) would get a language in front and lead nowhere.
      return { label: item.label, to, exact: true, locale: false as const, external: isFilePath(to) || undefined, ...(shown && { active: shown.value === to }) }
    })
  )
}
