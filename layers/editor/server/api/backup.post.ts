// The way to a copy of the whole blog, for one's own computer: GitHub packs
// the repository and hands it out itself, under an address that is valid for
// a few minutes. So nothing has to pass through this server, however large it
// is. The file with the key of the sign-in is marked in `.gitattributes` and
// left out by GitHub (server/utils/githubApp.ts).
export default defineEventHandler(async (event): Promise<{ address: string }> => {
  requireOwnOrigin(event)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const repository = editorRepository(event)
  if (!repository) throw createError({ statusCode: 404, statusMessage: 'Not available' })

  const token = await freshAccessToken(event)
  const { oauth, public: { editor } } = useRuntimeConfig(event)
  let answer: Response
  try {
    answer = await fetch(`${oauth.github.apiURL}/repos/${repository}/zipball/${encodeURIComponent(String(editor.branch))}`, {
      headers: { 'Accept': 'application/vnd.github+json', 'Authorization': `Bearer ${token}`, 'User-Agent': 'blog-editor' },
      redirect: 'manual'
    })
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'GitHub unreachable' })
  }
  if (answer.status === 401) await clearUserSession(event)
  const address = answer.headers.get('location')
  if (!address) throw createError({ statusCode: answer.status === 401 ? 401 : 502, statusMessage: 'No backup from GitHub' })
  return { address }
})
