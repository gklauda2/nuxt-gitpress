// Begins a sign-in by code: GitHub makes the code the user enters there.
export default defineEventHandler(async (event): Promise<{ switchAt: string } | { code: string, address: string, interval: number }> => {
  await requireDeviceSignIn(event)
  requireOwnOrigin(event)
  setResponseHeader(event, 'Cache-Control', 'no-store')

  const answer = await askGithub<{ device_code?: string, user_code?: string, verification_uri?: string, expires_in?: number, interval?: number }>(String(useRuntimeConfig(event).editor.deviceURL), { client_id: (await githubApp(event))!.clientId })
  // A new App does not sign in by code until its owner allows it. GitHub has
  // no way to ask for that while the App is made.
  const switchAt = await switchAddress(event)
  if (answer.error === 'device_flow_disabled' && switchAt) return { switchAt }
  if (!answer.device_code || !answer.user_code || !answer.verification_uri) {
    console.error('GitHub sign-in by code:', answer.error ?? 'no code received')
    throw createError({ statusCode: 502, statusMessage: 'No code received' })
  }

  const interval = answer.interval ?? 5
  const expiresIn = answer.expires_in ?? 900
  await replaceUserSession(event, {
    secure: {
      device: {
        deviceCode: answer.device_code,
        userCode: answer.user_code,
        address: answer.verification_uri,
        expiresAt: Date.now() + expiresIn * 1000,
        nextPollAt: Date.now() + interval * 1000,
        interval
      }
    }
  })
  return { code: answer.user_code, address: answer.verification_uri, interval }
})
