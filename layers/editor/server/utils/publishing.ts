import type { H3Event } from 'h3'
import { everyonePublishes, gitPerson, PUBLISHING_FILE, type GitPerson, type PublishRights } from '../../shared/utils/publishRights'

// Who may publish (shared/utils/publishRights.ts), as the server knows it.

interface Policy {
  limited: boolean
  everyone: boolean
  owner: { login: string, id: number }
  // Checksum of the file, to replace it.
  sha?: string
}

// Asked for with every commit: kept for a moment. Another instance of the
// server learns of a change that much later.
const KEEP_MS = 20_000
let kept: { repository: string, until: number, policy: Policy } | undefined
// Counts the changes: an answer from before one is not kept.
let changes = 0
const ids = new Map<string, number>()

const headersFor = (token: string) => ({ 'Accept': 'application/vnd.github+json', 'Authorization': `Bearer ${token}`, 'User-Agent': 'blog-editor' })

/** Path of the file in the repository. */
export function publishingPath(event: H3Event): string {
  return [...String(useRuntimeConfig(event).public.editor.contentPath).replace(/\/+$/, '').split('/').slice(0, -1), PUBLISHING_FILE].join('/')
}

export async function publishingPolicy(event: H3Event, token: string, fresh = false): Promise<Policy> {
  const { editor, oauth, public: { editor: { branch } } } = useRuntimeConfig(event)
  const repository = editorRepository(event)
  if (!fresh && kept?.repository === repository && kept.until > Date.now()) return kept.policy

  const asked = changes
  const headers = headersFor(token)
  const api = `${oauth.github.apiURL}/repos/${repository}`
  const { private: hidden, owner } = await $fetch<{ private?: boolean, owner: { login: string, id: number, type?: string } }>(api, { headers })
  // An organization is nobody who could publish; the free plan does not take its private repositories.
  const limited = String(editor.onVercel) === 'true' && hidden === true && owner.type !== 'Organization'
  const policy: Policy = { limited, everyone: false, owner: { login: owner.login, id: owner.id } }
  if (limited) {
    const found = await $fetch.raw<{ content?: string, sha?: string }>(`${api}/contents/${publishingPath(event)}`, { headers, query: { ref: branch }, ignoreResponseError: true })
    if (found.status !== 200 && found.status !== 404) throw createError({ statusCode: 502, statusMessage: 'GitHub unreachable' })
    if (found.status === 200) {
      policy.everyone = everyonePublishes(Buffer.from(found._data?.content ?? '', 'base64').toString('utf8'))
      policy.sha = found._data?.sha
    }
  }
  if (asked === changes) kept = { repository, until: Date.now() + KEEP_MS, policy }
  return policy
}

export function forgetPolicy() {
  kept = undefined
  changes++
}

export function rightsOf(policy: Policy, login: string): PublishRights {
  return {
    limited: policy.limited,
    everyone: policy.everyone,
    owner: policy.owner.login,
    isOwner: policy.owner.login.toLowerCase() === login.toLowerCase()
  }
}

/** The account that is signed in, as the one who made a commit. */
export async function signedInPerson(event: H3Event, token: string, login: string): Promise<GitPerson> {
  let id = ids.get(login)
  if (!id) {
    const account = await $fetch<{ id: number }>(`${useRuntimeConfig(event).oauth.github.apiURL}/user`, { headers: headersFor(token) })
    id = account.id
    ids.set(login, id)
  }
  return gitPerson(login, id)
}
