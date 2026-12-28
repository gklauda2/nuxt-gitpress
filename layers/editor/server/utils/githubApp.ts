import type { H3Event } from 'h3'

// The GitHub App the sign-in runs through. A blog that has been set up knows
// it from its configuration. A new one has none: whoever opens its
// administration first picks one, and until the blog is built with it, only
// the browser of that person remembers. Nothing is gained by picking one for
// the blog of somebody else: the choice enters the repository with the
// sign-in of an account that may write there (`rememberApp`).

export interface GithubApp {
  clientId: string
  // Its name in the address github.com/apps/<name>.
  name: string
}

/** Read by the build, see `nuxt.config.ts` of this layer. Nothing in it is secret. */
export const APP_FILE = 'github-app.json'

const CHOSEN_COOKIE = 'editor-github-app'
const STATE_COOKIE = 'editor-github-app-state'
const DAY = 60 * 60 * 24

const cookieOptions = (event: H3Event, maxAge: number) => ({
  path: useRuntimeConfig(event).app.baseURL,
  httpOnly: true,
  // GitHub leads back with a link from its own site, which `strict` would drop.
  sameSite: 'lax' as const,
  secure: !import.meta.dev && getRequestProtocol(event) === 'https',
  maxAge
})

function validApp(value: unknown): GithubApp | undefined {
  const { clientId, name } = (typeof value === 'object' && value !== null ? value : {}) as Partial<GithubApp>
  if (typeof clientId !== 'string' || !/^[\w.-]{6,64}$/.test(clientId)) return undefined
  if (typeof name !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(name)) return undefined
  return { clientId, name }
}

/** The App this browser picked for a blog that is not built with one yet. */
export function chosenApp(event: H3Event): GithubApp | undefined {
  if (useRuntimeConfig(event).oauth.github.clientId) return undefined
  try {
    return validApp(JSON.parse(getCookie(event, CHOSEN_COOKIE) ?? ''))
  } catch {
    return undefined
  }
}

export function chooseApp(event: H3Event, value: unknown): GithubApp {
  const app = validApp(value)
  if (!app) throw createError({ statusCode: 502, statusMessage: 'No App received' })
  setCookie(event, CHOSEN_COOKIE, JSON.stringify(app), cookieOptions(event, DAY))
  return app
}

export function githubApp(event: H3Event): GithubApp | undefined {
  const { oauth, editor } = useRuntimeConfig(event)
  const clientId = String(oauth.github.clientId || '')
  return clientId ? { clientId, name: String(editor.appName || '') } : chosenApp(event)
}

/** The App that serves every blog that wants it, if this version of the software names one. */
export const sharedApp = (event: H3Event) => validApp(useRuntimeConfig(event).editor.sharedApp)

/** Only a blog without an App can be given one here. */
export function requireNoApp(event: H3Event) {
  const { clientId, clientSecret } = useRuntimeConfig(event).oauth.github
  if (!editorRepository(event) || clientId || clientSecret) throw createError({ statusCode: 404, statusMessage: 'Not available' })
}

/** A word only this browser knows; GitHub returns it along with the new App. */
export function newAppState(event: H3Event): string {
  const state = crypto.randomUUID()
  setCookie(event, STATE_COOKIE, state, cookieOptions(event, 60 * 60))
  return state
}

export function takeAppState(event: H3Event): string {
  const state = getCookie(event, STATE_COOKIE) ?? ''
  deleteCookie(event, STATE_COOKIE, { path: useRuntimeConfig(event).app.baseURL })
  return state
}

/**
 * Writes the chosen App into the repository of the blog, with the rights of
 * the account that has just signed in. The next build knows it from there.
 * Returns whether it is there now.
 */
export async function rememberApp(event: H3Event, app: GithubApp, accessToken: string): Promise<boolean> {
  const { oauth, public: { editor } } = useRuntimeConfig(event)
  const folder = String(editor.contentPath).split('/').slice(0, -1)
  const address = `${oauth.github.apiURL}/repos/${editorRepository(event)}/contents/${[...folder, APP_FILE].join('/')}`
  const headers = { 'Accept': 'application/vnd.github+json', 'Authorization': `Bearer ${accessToken}`, 'User-Agent': 'blog-editor' }
  const branch = String(editor.branch)
  try {
    const found = await $fetch.raw(address, { headers, query: { ref: branch }, ignoreResponseError: true })
    // Set up already, perhaps by somebody else a moment ago: theirs stays.
    if (found.status === 200) return true
    if (found.status !== 404) return false
    await $fetch(address, {
      method: 'PUT',
      headers,
      body: {
        message: 'Set up the sign-in of the administration',
        content: Buffer.from(`${JSON.stringify(app, null, 2)}\n`).toString('base64'),
        branch
      }
    })
    return true
  } catch (error) {
    console.error('GitHub App not written:', (error as { statusCode?: number }).statusCode ?? 'no answer')
    return false
  }
}

export function forgetApp(event: H3Event) {
  deleteCookie(event, CHOSEN_COOKIE, { path: useRuntimeConfig(event).app.baseURL })
}
