// Proxy to the GitHub API. The editor in the browser knows no token: it calls
// this address, and the server attaches the token of the session. Reachable is
// only what the editor needs, and only the configured repository.

const PREFIX = '/api/github'

function hostOf(address: string): string {
  try {
    return new URL(address).host
  } catch {
    return ''
  }
}

/**
 * The hosts the editor is opened under: the one this server answers on, and
 * the one of the blog where the administration is passed on from a path of
 * it. Behind such a rewrite the server sees its own host only; the address
 * GitHub returns to (NUXT_OAUTH_GITHUB_REDIRECT_URL) names the other.
 */
function ownHosts(host: string, redirectUrl: unknown): string[] {
  const configured = typeof redirectUrl === 'string' ? hostOf(redirectUrl) : ''
  return [host, configured].filter(Boolean)
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const repository = editorRepository(event)
  const url = getRequestURL(event)
  // The path as this server routes it: without the path the administration
  // may live under (`/admin/`), which the address of the request still has.
  // A host that adds a closing slash to every address must not change the
  // address asked of GitHub.
  const routed = event.path.split('?')[0] ?? ''
  const asked = routed.slice(PREFIX.length).replace(/\/+$/, '')

  // The browser does not know the repository: it names it by an alias, and
  // a query gets the configured repository whatever it asked for.
  const method = event.method
  const sent = method === 'GET' ? undefined : await readRawBody(event)
  let path: string
  let body: string | undefined
  try {
    ({ path, body } = withRepository(asked, sent, repository))
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'Unreadable query' })
  }

  // `..` would lead out of the repository path when fetching.
  const repoPath = `/repos/${repository}`
  const known = path === '/user' || path === '/graphql' || path === repoPath || path.startsWith(`${repoPath}/`)
  if (!repository || !known || /\.\.|%2e|\\/i.test(path)) {
    throw createError({ statusCode: 403, statusMessage: 'Not allowed' })
  }

  // Writing calls only from the own site, not from a foreign one.
  if (method !== 'GET') {
    const origin = getRequestHeader(event, 'origin')
    if (!origin || !ownHosts(url.host, config.oauth.github.redirectURL).includes(hostOf(origin))) {
      throw createError({ statusCode: 403, statusMessage: 'Foreign origin' })
    }
  }

  const token = await freshAccessToken(event)
  let response: Response
  try {
    response = await fetch(`${config.oauth.github.apiURL}${path}${url.search}`, {
      method,
      headers: {
        'Accept': 'application/vnd.github+json',
        'Authorization': `Bearer ${token}`,
        'User-Agent': 'blog-editor',
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body
    })
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'GitHub unreachable' })
  }

  // The answers describe the state of the repository at this moment; a
  // stored copy would make the editor compare against an outdated one.
  setResponseHeader(event, 'Cache-Control', 'no-store')
  // GitHub no longer accepts the token (withdrawn, or the app removed): the
  // session is worth nothing, and without it the editor asks to sign in again.
  if (response.status === 401) await clearUserSession(event)
  setResponseStatus(event, response.status)
  if (response.status === 204) return null
  setResponseHeader(event, 'Content-Type', 'application/json; charset=utf-8')
  return await response.text()
})
