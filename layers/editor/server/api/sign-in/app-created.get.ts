// The way back from GitHub, where an App was just made for this blog. GitHub
// hands over its data for a code that is valid once. The private key that
// comes along could act without anybody signing in: the administration does
// not need it, it is not kept, and nobody gets to see it.
export default defineEventHandler(async (event) => {
  requireNoApp(event)
  const login = `${useRuntimeConfig(event).app.baseURL.replace(/\/+$/, '')}/login`

  const { code, state } = getQuery(event)
  const expected = await takeAppState(event)
  if (!expected || state !== expected || typeof code !== 'string' || !/^[\w-]+$/.test(code)) {
    return sendRedirect(event, `${login}?error=app`)
  }
  try {
    const made = await $fetch<{ client_id?: string, client_secret?: string, slug?: string, owner?: { login?: string } }>(`${useRuntimeConfig(event).oauth.github.apiURL}/app-manifests/${code}/conversions`, {
      method: 'POST',
      headers: { 'Accept': 'application/vnd.github+json', 'User-Agent': 'blog-editor' }
    })
    // Made in another account than the one of the blog, it could never reach
    // the repository. Which account that is, a visitor does not learn here.
    const maker = String(made.owner?.login ?? '')
    if (maker && maker.toLowerCase() !== editorRepository(event).split('/')[0]!.toLowerCase()) {
      return sendRedirect(event, `${login}?error=owner&account=${encodeURIComponent(maker)}`)
    }
    await chooseApp(event, { clientId: made.client_id, clientSecret: made.client_secret, name: made.slug, hosts: [getRequestURL(event).host] })
  } catch (error) {
    console.error('GitHub App not made:', (error as { statusCode?: number }).statusCode ?? 'no answer')
    return sendRedirect(event, `${login}?error=app`)
  }
  return sendRedirect(event, login)
})
