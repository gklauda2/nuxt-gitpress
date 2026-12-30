// The editor demands a sign-in as soon as a repository is configured.
// The previews stay open: they only show what the editor sends them.
const OPEN_PATHS = ['/login', '/preview', '/themes/preview']

export default defineNuxtRouteMiddleware((to) => {
  if (OPEN_PATHS.includes(to.path.replace(/\/$/, ''))) return
  if (import.meta.server) return

  const { configured, signedIn } = useEditorSession()
  if (configured.value && !signedIn.value) {
    return navigateTo({ path: '/login', query: { next: to.fullPath } })
  }
})
