// Sign-in via GitHub. The first call redirects to GitHub, the way back lands
// here again; the module checks the state on the way and exchanges the code for
// the token. Only those who can write to the configured repository get in.

import type { H3Event } from 'h3'

const NEXT_COOKIE = 'editor-next'

// The administration may live under a path of its own (`app.baseURL`,
// NUXT_APP_BASE_URL): every address it sends a reader to starts there.
const inApp = (event: H3Event, path: string) => `${useRuntimeConfig(event).app.baseURL.replace(/\/+$/, '')}${path}`

function loginPage(event: H3Event, reason: 'account' | 'permission' | 'setup' | 'login'): string {
  return inApp(event, `/login?error=${reason}`)
}

export default defineOAuthGitHubEventHandler({
  async onSuccess(received, { user, tokens }) {
    // The module describes the event with a newer type; it is the same.
    const event = received as unknown as H3Event
    const login = String(user.login ?? '')
    const problem = await accessProblem(event, login, String(tokens.access_token ?? ''))
    if (problem) return sendRedirect(event, loginPage(event, problem))

    await setUserSession(event, {
      user: {
        login,
        name: typeof user.name === 'string' && user.name ? user.name : login,
        avatarUrl: typeof user.avatar_url === 'string' ? user.avatar_url : ''
      },
      secure: tokensFromResponse(tokens)
    })

    // Back to where the sign-in was demanded, but only within the editor.
    const next = getCookie(event, NEXT_COOKIE) ?? ''
    deleteCookie(event, NEXT_COOKIE, { path: '/' })
    return sendRedirect(event, inApp(event, isInternalPath(next) ? next : '/'))
  },

  onError(received, error) {
    const event = received as unknown as H3Event
    console.error('GitHub sign-in:', error.message)
    const missing = /missing|NUXT_OAUTH/i.test(error.message)
    return sendRedirect(event, loginPage(event, missing ? 'setup' : 'login'))
  }
})
