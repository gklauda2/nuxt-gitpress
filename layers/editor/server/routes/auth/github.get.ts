// Sign-in via GitHub. The first call redirects to GitHub, the way back lands
// here again; the module checks the state on the way and exchanges the code for
// the token. Only those who can write to the configured repository get in.
// GitHub also leads here after an App of the blog's own was installed.

import type { H3Event } from 'h3'

const NEXT_COOKIE = 'editor-next'

// The administration may live under a path of its own (`app.baseURL`,
// NUXT_APP_BASE_URL): every address it sends a reader to starts there.
const inApp = (event: H3Event, path: string) => `${useRuntimeConfig(event).app.baseURL.replace(/\/+$/, '')}${path}`

function loginPage(event: H3Event, reason: 'account' | 'permission' | 'setup' | 'login', account = ''): string {
  return inApp(event, `/login?error=${reason}${account ? `&account=${encodeURIComponent(account)}` : ''}`)
}

const signIn = (app: GithubApp | undefined) => defineOAuthGitHubEventHandler({
  config: app?.clientSecret ? { clientId: app.clientId, clientSecret: app.clientSecret } : {},

  async onSuccess(received, { user, tokens }) {
    // The module describes the event with a newer type; it is the same.
    const event = received as unknown as H3Event
    const login = String(user.login ?? '')
    const accessToken = String(tokens.access_token ?? '')
    const problem = await accessProblem(event, login, accessToken)
    // Named only here: the account may write to it, and everyone can see it.
    if (problem === 'public') return sendRedirect(event, inApp(event, `/login?error=public&repository=${encodeURIComponent(editorRepository(event))}`))
    if (problem) return sendRedirect(event, loginPage(event, problem, login))

    // A blog that was just given its App learns it here for good, and one
    // that has moved to another address learns that.
    const chosen = await chosenApp(event)
    const moved = app?.hosts?.length && !knowsHost(event, app)
    const finished = app && (chosen || moved) ? await rememberApp(event, app, accessToken) : true

    await setUserSession(event, {
      user: {
        login,
        name: typeof user.name === 'string' && user.name ? user.name : login,
        avatarUrl: typeof user.avatar_url === 'string' ? user.avatar_url : ''
      },
      secure: { ...tokensFromResponse(tokens), ...(app ? { clientId: app.clientId } : {}) }
    })
    if (!finished) return sendRedirect(event, inApp(event, '/?setup=unfinished'))
    if (await secretIsPublic(event, accessToken)) return sendRedirect(event, inApp(event, '/?setup=public'))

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

export default defineEventHandler(async event => signIn(await githubApp(event))(event as never))
