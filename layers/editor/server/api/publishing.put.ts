/**
 * The owner decides who may publish, or releases what others changed; written
 * as a commit of theirs. A release changes the file as well: an empty commit
 * would look to the host as if there was nothing to build.
 */
export default defineEventHandler(async (event) => {
  requireOwnOrigin(event)
  const { user } = await requireUserSession(event)
  const { everyone: wanted, release, message } = await readBody<{ everyone?: unknown, release?: unknown, message?: unknown }>(event) ?? {}
  if (typeof wanted !== 'boolean' && release !== true) throw createError({ statusCode: 400, statusMessage: 'Unreadable request' })

  setResponseHeader(event, 'Cache-Control', 'no-store')
  const token = await freshAccessToken(event)
  const login = String((user as { login?: string }).login ?? '')
  const policy = await publishingPolicy(event, token, true)
  const rights = rightsOf(policy, login)
  if (!rights.limited || !rights.isOwner) throw createError({ statusCode: 403, statusMessage: 'Not allowed' })
  // A release decides nothing: it may come from a window that knows an older setting.
  const everyone = release === true ? rights.everyone : wanted === true
  if (everyone === rights.everyone && release !== true) return { rights }

  const { oauth, public: { editor: { branch } } } = useRuntimeConfig(event)
  const { commit } = await $fetch<{ commit: { sha: string } }>(`${oauth.github.apiURL}/repos/${editorRepository(event)}/contents/${publishingPath(event)}`, {
    method: 'PUT',
    headers: { 'Accept': 'application/vnd.github+json', 'Authorization': `Bearer ${token}`, 'User-Agent': 'blog-editor' },
    body: {
      message: typeof message === 'string' && message.trim() ? message.trim().slice(0, 200) : 'Change who may publish',
      content: Buffer.from(`${JSON.stringify({ everyone, ...(release === true ? { released: new Date().toISOString() } : {}) }, null, 2)}\n`).toString('base64'),
      branch,
      ...(policy.sha ? { sha: policy.sha } : {})
    }
  }).finally(forgetPolicy)
  return { rights: { ...rights, everyone }, commit: commit.sha }
})
