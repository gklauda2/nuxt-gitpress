// Gives a new blog its GitHub App: the shared one at once, or one of its own,
// which GitHub makes from a form the browser sends there. GitHub then leads
// back to `app-created`.
export default defineEventHandler(async (event): Promise<{ address?: string }> => {
  requireNoApp(event)
  requireOwnOrigin(event)
  setResponseHeader(event, 'Cache-Control', 'no-store')

  const { shared } = await readBody<{ shared?: boolean }>(event) ?? {}
  // A sign-in begun with another App is of no use any more.
  await clearUserSession(event)
  if (shared) {
    await chooseApp(event, sharedApp(event))
    return {}
  }
  return { address: `${useRuntimeConfig(event).editor.githubURL}/settings/apps/new?state=${await newAppState(event)}` }
})
