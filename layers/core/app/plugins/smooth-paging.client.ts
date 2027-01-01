// Turning the page of a list scrolls up to its beginning instead of jumping
// there: the list stays the same one, only further on. Everything else is as
// the router does it; the way back through the history returns to the place
// one came from, and who asked for less motion gets none.
// Nuxt puts its own behavior in place after the plugins: this one wraps it then.
export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.hook('app:mounted', () => {
    const { options } = useRouter()
    const before = options.scrollBehavior
    if (!before) return
    options.scrollBehavior = async (to, from, savedPosition) => {
      const position = await before(to, from, savedPosition)
      if (!position || savedPosition || to.hash || !isSameList(to.path, from.path)) return position
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return position
      return { ...position, behavior: 'smooth' }
    }
  })
})
