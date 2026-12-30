// Proxy to the GitHub API. The editor in the browser knows no token: it calls
// this address, and the server attaches the token of the session. Reachable is
// only what the editor needs, and only the configured repository. Whose name a
// commit bears is decided here as well (shared/utils/publishRights.ts).
import { gitPerson, makesCommit, withPeople, writesRights } from '../../../shared/utils/publishRights'

const PREFIX = '/api/github'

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

  const repoPath = `/repos/${repository}`
  const known = path === '/user' || path === '/graphql' || path === repoPath || path.startsWith(`${repoPath}/`)
  if (!repository || !known || leavesRepository(path)) {
    throw createError({ statusCode: 403, statusMessage: 'Not allowed' })
  }

  // Writing calls only from the own site, not from a foreign one.
  if (method !== 'GET') requireOwnOrigin(event)

  const token = await freshAccessToken(event)

  if (method !== 'GET') {
    let decides: boolean
    try {
      decides = writesRights(path, body, publishingPath(event))
    } catch {
      throw createError({ statusCode: 400, statusMessage: 'Unreadable request' })
    }
    const commits = makesCommit(method, path)
    // Most of what is posted only asks for something.
    if (decides || commits) {
      const login = String(((await requireUserSession(event)).user as { login?: string }).login ?? '')
      const policy = await publishingPolicy(event, token)
      const { limited, everyone, isOwner } = rightsOf(policy, login)
      if (limited && !isOwner) {
        if (decides) throw createError({ statusCode: 403, statusMessage: 'Not allowed' })
        body = withPeople(body, everyone
          ? { author: gitPerson(policy.owner.login, policy.owner.id), committer: await signedInPerson(event, token, login) }
          : undefined)
      }
    }
  }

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
