import type { H3Event } from 'h3'

// Sign-in by code (the "device flow" of GitHub). It needs the client ID of a
// GitHub App and nothing secret, so that one App can serve many blogs: the
// user enters a short code at GitHub, and this server asks GitHub until that
// happened. The code this server asks with stays in the protected part of
// the session cookie; the browser only sees the one to be entered.

export interface PendingSignIn {
  deviceCode: string
  // What the user enters, and where: shown again after the page was reloaded.
  userCode: string
  address: string
  // Points in time in milliseconds.
  expiresAt: number
  nextPollAt: number
  interval: number
}

interface DeviceSession {
  device?: PendingSignIn
  // Signed in at GitHub, but the App does not reach the repository yet.
  waiting?: StoredTokens
}

/** How this instance signs in: with a secret over GitHub and back, without one by code. */
export function signInMethod(event?: H3Event): 'web' | 'device' {
  const { clientId, clientSecret } = useRuntimeConfig(event).oauth.github
  return clientId && !clientSecret ? 'device' : 'web'
}

export function requireDeviceSignIn(event: H3Event) {
  if (!editorRepository(event) || signInMethod(event) !== 'device') {
    throw createError({ statusCode: 404, statusMessage: 'Not available' })
  }
}

export async function deviceSession(event: H3Event): Promise<DeviceSession> {
  return ((await getUserSession(event)).secure ?? {}) as DeviceSession
}

/** Where the App is given access to a repository; nothing if its name is not known. */
export function installAddress(event: H3Event): string | undefined {
  const { appName, githubURL } = useRuntimeConfig(event).editor
  return appName ? `${githubURL}/apps/${encodeURIComponent(String(appName))}/installations/new` : undefined
}

/** A call to one of the sign-in addresses of GitHub, which report problems in the body of a 200. */
export async function askGithub<T>(address: string, fields: Record<string, string>): Promise<T & { error?: string }> {
  try {
    return await $fetch<T & { error?: string }>(address, {
      method: 'POST',
      headers: { 'Accept': 'application/json', 'User-Agent': 'blog-editor' },
      body: new URLSearchParams(fields)
    })
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'GitHub unreachable' })
  }
}

/** Opens the session if the account may write; otherwise keeps the token until the App reaches the repository. */
export async function finishDeviceSignIn(event: H3Event, tokens: StoredTokens): Promise<{ state: 'done' | 'account' | 'access' | 'expired', install?: string }> {
  const config = useRuntimeConfig(event)
  let account: { login?: string, name?: string, avatar_url?: string }
  try {
    account = await $fetch(`${config.oauth.github.apiURL}/user`, {
      headers: { 'Accept': 'application/vnd.github+json', 'Authorization': `Bearer ${tokens.accessToken}`, 'User-Agent': 'blog-editor' }
    })
  } catch (error) {
    // The token has run out or was taken back while it waited for access.
    if ((error as { statusCode?: number }).statusCode === 401) {
      await clearUserSession(event)
      return { state: 'expired' }
    }
    throw createError({ statusCode: 502, statusMessage: 'GitHub unreachable' })
  }
  const login = String(account.login ?? '')
  const problem = await accessProblem(event, login, tokens.accessToken)
  if (problem === 'account') {
    await clearUserSession(event)
    return { state: 'account' }
  }
  if (problem) {
    await replaceUserSession(event, { secure: { waiting: tokens } })
    return { state: 'access', install: installAddress(event) }
  }
  await replaceUserSession(event, {
    user: { login, name: account.name || login, avatarUrl: account.avatar_url ?? '' },
    secure: tokens
  })
  return { state: 'done' }
}
