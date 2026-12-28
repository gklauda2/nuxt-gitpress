// Asks GitHub whether the code has been entered, and lets the account in if
// it may write to the repository. Also called again after the App was given
// access to the repository, without a new code.
type State = 'pending' | 'expired' | 'denied' | 'done' | 'account' | 'access' | 'public'

export default defineEventHandler(async (event): Promise<{ state: State, interval?: number, install?: string, repository?: string, login?: string, unfinished?: boolean }> => {
  await requireDeviceSignIn(event)
  requireOwnOrigin(event)
  setResponseHeader(event, 'Cache-Control', 'no-store')

  // Another window of this browser was quicker: it shares the session.
  if ((await getUserSession(event)).user) return { state: 'done' }

  const { device, waiting } = await deviceSession(event)
  if (waiting) return await finishDeviceSignIn(event, waiting)
  if (!device || device.expiresAt < Date.now()) return { state: 'expired' }

  // GitHub slows down whoever asks too often; so this server does not.
  const wait = Math.ceil((device.nextPollAt - Date.now()) / 1000)
  if (wait > 0) return { state: 'pending', interval: wait }

  const clientId = (await githubApp(event))!.clientId
  const { tokenURL } = useRuntimeConfig(event).oauth.github
  const answer = await askGithub<{ access_token?: string, refresh_token?: string, expires_in?: number, interval?: number }>(String(tokenURL), {
    client_id: clientId,
    device_code: device.deviceCode,
    grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
  })
  if (answer.access_token) {
    // GitHub hands out the token once. It is kept before anything else is
    // asked, so that an answer that fails to come does not cost the sign-in.
    const tokens = { ...tokensFromResponse(answer), clientId }
    await replaceUserSession(event, { secure: { waiting: tokens } })
    try {
      return await finishDeviceSignIn(event, tokens)
    } catch {
      return { state: 'pending', interval: device.interval }
    }
  }

  if (answer.error === 'authorization_pending' || answer.error === 'slow_down') {
    const interval = answer.error === 'slow_down' ? answer.interval ?? device.interval + 5 : device.interval
    await replaceUserSession(event, { secure: { device: { ...device, interval, nextPollAt: Date.now() + interval * 1000 } } })
    return { state: 'pending', interval }
  }
  await clearUserSession(event)
  if (answer.error !== 'access_denied' && answer.error !== 'expired_token') console.error('GitHub sign-in by code:', answer.error)
  return { state: answer.error === 'access_denied' ? 'denied' : 'expired' }
})
