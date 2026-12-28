import type { H3Event } from 'h3'

export type AccessProblem = 'account' | 'permission'

/**
 * Whether an account may use the editor: only those who can write to the
 * configured repository, and, where a list of accounts is set, are on it.
 * Returns what stands in the way, or nothing.
 */
export async function accessProblem(event: H3Event, login: string, accessToken: string): Promise<AccessProblem | undefined> {
  const config = useRuntimeConfig(event)
  const repository = editorRepository(event)

  const allowed = String(config.editor.allowedUsers ?? '')
    .split(',').map(name => name.trim().toLowerCase()).filter(Boolean)
  if (allowed.length && !allowed.includes(login.toLowerCase())) return 'account'
  if (!repository) return 'permission'

  // Write permission: GitHub states it on the repository. If the token does
  // not see the repository at all (app not installed there), the answer is 404.
  try {
    const repo = await $fetch<{ permissions?: { push?: boolean } }>(`${config.oauth.github.apiURL}/repos/${repository}`, {
      headers: {
        'Accept': 'application/vnd.github+json',
        'Authorization': `Bearer ${accessToken}`,
        'User-Agent': 'blog-editor'
      }
    })
    return repo.permissions?.push === true ? undefined : 'permission'
  } catch {
    return 'permission'
  }
}
