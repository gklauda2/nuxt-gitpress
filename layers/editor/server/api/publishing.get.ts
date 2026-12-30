/** Who may publish, and whether that is up to whoever asks. */
export default defineEventHandler(async (event) => {
  const { user } = await requireUserSession(event)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  const token = await freshAccessToken(event)
  return rightsOf(await publishingPolicy(event, token, true), String((user as { login?: string }).login ?? ''))
})
