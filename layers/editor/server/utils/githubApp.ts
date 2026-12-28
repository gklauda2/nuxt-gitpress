import type { H3Event } from 'h3'
import { defineEventHandler as portable, useSession } from 'nuxt/server'
import updateWorkflow from '#blog/update-workflow'

// The GitHub App the sign-in runs through. A blog that has been set up knows
// it from its configuration. A new one has none: whoever opens its
// administration first picks one, and until the blog is built with it, only
// the browser of that person remembers, in a sealed cookie. Nothing is gained
// by picking one for the blog of somebody else: the choice enters the
// repository with the sign-in of an account that may write there
// (`rememberApp`).

export interface GithubApp {
  clientId: string
  // Its name in the address github.com/apps/<name>.
  name: string
  // For the sign-in over GitHub and back. Alone it opens nothing: it takes
  // somebody who signs in as well. Without it the sign-in goes by code.
  clientSecret?: string
  // The hosts GitHub leads back to after the sign-in. Empty: not known.
  hosts?: string[]
}

// A type, not an interface: only that fits what a session may hold.
type Setup = {
  app?: GithubApp
  // A word only this browser knows; GitHub returns it along with the new App.
  state?: string
}

/** Read by the build, see `nuxt.config.ts` of this layer. */
const APP_FILE = 'github-app.json'
/** Has GitHub leave the file with the secret out of every archive of the repository, and so out of a backup. */
const LEFT_OUT = `${APP_FILE} export-ignore`
/** Keeps the blog current by itself. Vercel leaves it out when it copies a blog to start from. */
const UPDATE_FILE = '.github/workflows/update.yml'

// The sessions of Nuxt take an event of another form than Nitro hands over.
const toPortable = portable(event => event) as unknown as (event: H3Event) => never

const setupSession = (event: H3Event) => useSession<Setup>(toPortable(event), {
  name: 'editor-setup',
  maxAge: 60 * 60 * 24,
  cookie: {
    path: useRuntimeConfig(event).app.baseURL,
    httpOnly: true,
    // GitHub leads back with a link from its own site, which `strict` would drop.
    sameSite: 'lax',
    secure: !import.meta.dev && getRequestProtocol(event) === 'https'
  }
})

function validApp(value: unknown): GithubApp | undefined {
  const { clientId, name, clientSecret, hosts } = (typeof value === 'object' && value !== null ? value : {}) as Partial<GithubApp>
  if (typeof clientId !== 'string' || !/^[\w.-]{6,64}$/.test(clientId)) return undefined
  if (typeof name !== 'string' || !/^[a-z0-9-]{1,64}$/i.test(name)) return undefined
  return {
    clientId,
    name,
    ...(typeof clientSecret === 'string' && /^\w{16,128}$/.test(clientSecret) ? { clientSecret } : {}),
    ...(hosts ? { hosts } : {})
  }
}

/** The App this instance was built or configured with. */
function builtApp(event: H3Event): GithubApp | undefined {
  const { oauth: { github }, editor } = useRuntimeConfig(event)
  if (!github.clientId) return undefined
  return {
    clientId: String(github.clientId),
    name: String(editor.appName || ''),
    clientSecret: String(github.clientSecret || '') || undefined,
    hosts: Array.isArray(editor.appHosts) ? editor.appHosts as string[] : []
  }
}

/** The App this browser picked for a blog that is not built with one yet. */
export async function chosenApp(event: H3Event): Promise<GithubApp | undefined> {
  return builtApp(event) ? undefined : (await setupSession(event)).data.app
}

export async function githubApp(event: H3Event): Promise<GithubApp | undefined> {
  return builtApp(event) ?? await chosenApp(event)
}

export async function chooseApp(event: H3Event, value: unknown) {
  const app = validApp(value)
  if (!app) throw createError({ statusCode: 502, statusMessage: 'No App received' })
  await (await setupSession(event)).update({ app, state: undefined })
}

export async function forgetApp(event: H3Event) {
  await (await setupSession(event)).clear()
}

/** The App that serves every blog that wants it, if this version of the software names one. */
export const sharedApp = (event: H3Event) => validApp(useRuntimeConfig(event).editor.sharedApp)

/** Only a blog without an App can be given one here. */
export function requireNoApp(event: H3Event) {
  const { clientId, clientSecret } = useRuntimeConfig(event).oauth.github
  if (!editorRepository(event) || clientId || clientSecret) throw createError({ statusCode: 404, statusMessage: 'Not available' })
}

export async function newAppState(event: H3Event): Promise<string> {
  const state = crypto.randomUUID()
  await (await setupSession(event)).update({ state, app: undefined })
  return state
}

export async function takeAppState(event: H3Event): Promise<string> {
  const session = await setupSession(event)
  const state = session.data.state ?? ''
  if (state) await session.update({ state: undefined })
  return state
}

/** Whether GitHub leads back to the address the administration is opened under. */
export function knowsHost(event: H3Event, app: GithubApp | undefined): boolean {
  return !app?.clientSecret || !app.hosts?.length || app.hosts.includes(getRequestURL(event).host)
}

/** Whether everyone can read the secret of the App, because its repository was made public. */
export async function secretIsPublic(event: H3Event, accessToken: string): Promise<boolean> {
  const app = builtApp(event)
  // Only an App from the file in the repository names its hosts.
  if (!app?.clientSecret || !app.hosts?.length) return false
  try {
    const { private: hidden } = await $fetch<{ private?: boolean }>(`${useRuntimeConfig(event).oauth.github.apiURL}/repos/${editorRepository(event)}`, {
      headers: { 'Accept': 'application/vnd.github+json', 'Authorization': `Bearer ${accessToken}`, 'User-Agent': 'blog-editor' }
    })
    return hidden === false
  } catch {
    return false
  }
}

/**
 * Writes what the setup brought into the repository of the blog, as one commit
 * and with the rights of the account that has just signed in: the App, which
 * the next build knows from there, and the workflow that keeps the blog
 * current, if it is missing. Also adds the address of the blog when it has
 * changed. Returns whether everything the sign-in needs is there now.
 *
 * A repository everyone can read gets nothing: the secret would be public.
 */
export async function rememberApp(event: H3Event, app: GithubApp, accessToken: string): Promise<boolean> {
  const { oauth, public: { editor } } = useRuntimeConfig(event)
  const { apiURL } = oauth.github
  const repository = editorRepository(event)
  const branch = String(editor.branch)
  const headers = { 'Accept': 'application/vnd.github+json', 'Authorization': `Bearer ${accessToken}`, 'User-Agent': 'blog-editor' }
  const folder = String(editor.contentPath).split('/').slice(0, -1)
  const appPath = [...folder, APP_FILE].join('/')
  const attributesPath = [...folder, '.gitattributes'].join('/')
  const encode = (text: string) => Buffer.from(text).toString('base64')

  const read = async (path: string): Promise<string | undefined> => {
    const found = await $fetch.raw<{ content?: string }>(`${apiURL}/repos/${repository}/contents/${path}`, { headers, query: { ref: branch }, ignoreResponseError: true })
    if (found.status === 404) return undefined
    if (found.status !== 200) throw new Error(`${path}: ${found.status}`)
    return Buffer.from(found._data?.content ?? '', 'base64').toString('utf8')
  }
  const commit = async (additions: Array<{ path: string, contents: string }>, head: string) => {
    const answer = await $fetch<{ errors?: Array<{ message?: string }> }>(`${apiURL}/graphql`, {
      method: 'POST',
      headers,
      body: {
        query: 'mutation($input: CreateCommitOnBranchInput!) { createCommitOnBranch(input: $input) { commit { oid } } }',
        variables: {
          input: {
            branch: { repositoryNameWithOwner: repository, branchName: branch },
            message: { headline: 'Set up the sign-in of the administration' },
            expectedHeadOid: head,
            fileChanges: { additions }
          }
        }
      }
    })
    if (answer.errors?.length) throw new Error(answer.errors[0]?.message ?? 'refused')
  }

  try {
    const stored = await read(appPath)
    const known = stored ? validApp(JSON.parse(stored)) : undefined
    // Set up already, perhaps by somebody else a moment ago: theirs stays.
    if (known && known.clientId !== app.clientId) return true
    const host = getRequestURL(event).host
    if (known && (!known.clientSecret || known.hosts?.includes(host))) return true

    const { private: hidden } = await $fetch<{ private?: boolean }>(`${apiURL}/repos/${repository}`, { headers })
    if (hidden !== true) return false
    const { object } = await $fetch<{ object: { sha: string } }>(`${apiURL}/repos/${repository}/git/ref/heads/${branch}`, { headers })
    const kept: GithubApp = {
      clientId: app.clientId,
      name: app.name,
      ...(app.clientSecret
        ? { clientSecret: app.clientSecret, hosts: [...new Set([...known?.hosts ?? app.hosts ?? [], host])] }
        : {})
    }
    const files = [{ path: appPath, contents: encode(`${JSON.stringify(kept, null, 2)}\n`) }]
    if (kept.clientSecret) {
      const attributes = await read(attributesPath) ?? ''
      if (!attributes.split(/\r?\n/).includes(LEFT_OUT)) {
        files.push({ path: attributesPath, contents: encode(`${attributes.trimEnd()}\n\n# The key of the sign-in stays out of backups.\n${LEFT_OUT}\n`.trimStart()) })
      }
    }
    const workflow = !known && await read(UPDATE_FILE) === undefined
      ? [{ path: UPDATE_FILE, contents: encode(updateWorkflow) }]
      : []
    try {
      await commit([...files, ...workflow], object.sha)
    } catch (error) {
      // The App may lack the right to write workflows; the sign-in matters more.
      if (!workflow.length) throw error
      console.error('Update workflow not written:', (error as Error).message)
      await commit(files, object.sha)
    }
    return true
  } catch (error) {
    console.error('GitHub App not written:', (error as Error).message)
    return false
  }
}
