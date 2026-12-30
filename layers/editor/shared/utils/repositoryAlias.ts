/**
 * What the editor in the browser writes where the repository belongs. Only
 * the server knows the name of the repository and puts it in (see
 * `server/api/github/[...path].ts`): whoever finds the address of the
 * administration cannot read from it where the blog is kept.
 */
export const REPOSITORY_ALIAS = '~/~'

/**
 * A request of the editor as GitHub has to get it: the alias in the path
 * becomes the repository, and a query (`/graphql`) names the configured
 * repository in its variables, whatever was sent. Throws if the body of a
 * query cannot be read.
 */
export function withRepository(path: string, body: string | undefined, repository: string): { path: string, body: string | undefined } {
  const alias = `/repos/${REPOSITORY_ALIAS}`
  const resolved = path === alias || path.startsWith(`${alias}/`)
    ? `/repos/${repository}${path.slice(alias.length)}`
    : path
  if (resolved !== '/graphql' || !body) return { path: resolved, body }

  const sent = JSON.parse(body) as { variables?: Record<string, unknown> }
  if (!sent.variables || !('owner' in sent.variables || 'name' in sent.variables)) return { path: resolved, body }
  const [owner, name] = repository.split('/')
  return { path: resolved, body: JSON.stringify({ ...sent, variables: { ...sent.variables, owner, name } }) }
}

/**
 * Whether a path would leave the repository when it is fetched: `..` between
 * two slashes, however it is written. The dots of a comparison (`one...two`)
 * and of a file name stay where they are.
 */
export function leavesRepository(path: string): boolean {
  return /(?:^|\/)\.\.(?:\/|$)|\.\.%2f|%2f\.\.|%2e|\\/i.test(path)
}
