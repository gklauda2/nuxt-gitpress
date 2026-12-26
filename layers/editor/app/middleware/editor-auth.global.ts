// The editor demands a sign-in as soon as a repository is configured.
// The preview stays open: it only shows what the editor sends it.
const OPEN_PATHS = ['/login', '/preview']

export default defineNuxtRouteMiddleware((to) => {
  if (OPEN_PATHS.includes(to.path.replace(/\/$/, ''))) return
  if (import.meta.server) return

  const { configured, signedIn } = useEditorSession()
  if (configured.value && !signedIn.value) {
    return navigateTo({ path: '/login', query: { next: to.fullPath } })
  }
})
