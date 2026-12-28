// The way back from GitHub, where an App was just made for this blog. GitHub
// hands over its data for a code that is valid once. With it come a private
// key and a client secret: the administration needs neither, they are not
// kept, and nobody gets to see them.
export default defineEventHandler(async (event) => {
  requireNoApp(event)
  const login = `${useRuntimeConfig(event).app.baseURL.replace(/\/+$/, '')}/login`

  const { code, state } = getQuery(event)
  const expected = takeAppState(event)
  if (!expected || state !== expected || typeof code !== 'string' || !/^[\w-]+$/.test(code)) {
    return sendRedirect(event, `${login}?error=app`)
  }
  try {
    const made = await $fetch<{ client_id?: string, slug?: string }>(`${useRuntimeConfig(event).oauth.github.apiURL}/app-manifests/${code}/conversions`, {
      method: 'POST',
      headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'blog-editor' }
    })
    chooseApp(event, { clientId: made.client_id, name: made.slug })
  } catch (error) {
    console.error('GitHub App not made:', (error as { statusCode?: number }).statusCode ?? 'no answer')
    return sendRedirect(event, `${login}?error=app`)
  }
  return sendRedirect(event, login)
})
