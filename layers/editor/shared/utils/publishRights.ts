// Who may publish. Vercel builds a private repository in its free plan only
// for commits whose author is the account the project belongs to. The owner
// decides what that means for the others who write: they save drafts and the
// owner publishes, or every change names the owner as its author.

/** Lies next to the content folder; only the owner may write it through the administration. */
export const PUBLISHING_FILE = 'publishing.json'

export interface PublishRights {
  // Whether the host makes this difference at all.
  limited: boolean
  // Everyone who can write may publish.
  everyone: boolean
  // Account name of the owner
  owner: string
  isOwner: boolean
}

export const mayPublish = ({ limited, everyone, isOwner }: PublishRights) => !limited || everyone || isOwner

/** Whether the file lets everyone publish; anything unreadable does not. */
export function everyonePublishes(text: string | undefined): boolean {
  try {
    return (JSON.parse(text ?? '') as { everyone?: unknown } | null)?.everyone === true
  } catch {
    return false
  }
}

export interface GitPerson {
  name: string
  email: string
}

/** An account as author or committer, under the address GitHub gives it: nobody's own is named. */
export function gitPerson(login: string, id?: number): GitPerson {
  return { name: login, email: `${id ? `${id}+` : ''}${login}@users.noreply.github.com` }
}

/** The path below the repository, as GitHub understands it. */
function plainPath(path: string): string {
  let plain = path.split(/[?#]/)[0] ?? ''
  try {
    plain = decodeURIComponent(plain)
  } catch {
    // Not a valid escape: GitHub will not find it either.
  }
  return plain.split('/').filter(part => part && part !== '.').join('/')
}

/**
 * Whether a request writes the file that says who may publish. It keeps the
 * administration from doing so, not somebody who knows their way around Git:
 * who may write to the repository can change the file at GitHub anyway.
 */
export function writesRights(path: string, body: string | undefined, file: string): boolean {
  // A mutation can write any file, and the administration sends none.
  if (path.startsWith('/graphql')) return /\bmutation\b/.test(String(readBody(body).query))
  const below = plainPath(path).split('/').slice(3).join('/')
  if (below.startsWith('contents/')) return below.slice('contents/'.length).toLowerCase() === file.toLowerCase()
  if (below !== 'git/trees') return false
  const { tree } = readBody(body)
  // Also a folder above it, which would bring its own.
  return Array.isArray(tree) && tree.some((entry: { path?: unknown }) => {
    const written = plainPath(encodeURI(String(entry?.path ?? ''))).toLowerCase()
    return written === file.toLowerCase() || file.toLowerCase().startsWith(`${written}/`)
  })
}

function readBody(body: string | undefined): Record<string, unknown> {
  const read: unknown = body ? JSON.parse(body) : {}
  return typeof read === 'object' && read !== null ? read as Record<string, unknown> : {}
}

/** Whether a request makes a commit whose author can be named. */
export function makesCommit(method: string, path: string): boolean {
  const below = plainPath(path).split('/').slice(3).join('/')
  return ((method === 'PUT' || method === 'DELETE') && below.startsWith('contents/')) || (method === 'POST' && below === 'git/commits')
}

/**
 * The body of a commit with the people it names. Without any, whatever was
 * sent is taken out: GitHub then names the account itself.
 */
export function withPeople(body: string | undefined, people?: { author: GitPerson, committer: GitPerson }): string {
  const { author: _author, committer: _committer, ...rest } = readBody(body)
  return JSON.stringify({ ...rest, ...people })
}
