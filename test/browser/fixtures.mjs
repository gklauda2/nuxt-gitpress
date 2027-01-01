// What every browser test gets: the built administration, signed in, on a blog
// that holds only what the test puts there.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { fileURLToPath } from 'node:url'
import { test as base, expect } from '@playwright/test'
import { createFakeGithub, REPOSITORY } from './fakeGithub.mjs'

export { expect }

const SERVER = fileURLToPath(new URL('../../sites/demo/.output/server/index.mjs', import.meta.url))

/** A post as it lies in the repository, the way the administration writes it; `head` adds or replaces lines of its head. */
export function postFile(body, head = {}) {
  const fields = { postId: 1, title: 'A post', date: '"2026-01-02"', categories: '[News]', tags: '[]', ...head }
  return `---\n${Object.entries(fields).map(([name, value]) => `${name}: ${value}`).join('\n')}\n---\n\n${body}\n`
}

export const POST = 'content/posts/2026-01-02-a-post.md'

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(0, 'localhost', () => {
      const { port } = probe.address()
      probe.close(() => resolve(port))
    })
  })
}

async function startAdministration(github) {
  if (!existsSync(SERVER)) throw new Error('The administration is not built: npm run build:admin')
  const port = await freePort()
  const address = `http://localhost:${port}`
  const server = spawn(process.execPath, [SERVER], {
    env: {
      // Nothing of the machine it runs on may lead to a real repository.
      PATH: process.env.PATH,
      SystemRoot: process.env.SystemRoot,
      PORT: String(port),
      HOST: 'localhost',
      NUXT_APP_SECRET: 'only-for-the-browser-tests-of-this-repository',
      NUXT_EDITOR_REPOSITORY: REPOSITORY,
      NUXT_PUBLIC_EDITOR_CONTENT_PATH: 'content',
      NUXT_PUBLIC_EDITOR_PUBLIC_PATH: 'public',
      NUXT_OAUTH_GITHUB_CLIENT_ID: 'test-client',
      NUXT_OAUTH_GITHUB_CLIENT_SECRET: 'test-secret',
      NUXT_OAUTH_GITHUB_AUTHORIZATION_URL: `${github}/login/oauth/authorize`,
      NUXT_OAUTH_GITHUB_TOKEN_URL: `${github}/login/oauth/access_token`,
      NUXT_OAUTH_GITHUB_API_URL: github
    },
    stdio: ['ignore', 'pipe', 'pipe']
  })
  let output = ''
  for (const stream of [server.stdout, server.stderr]) stream.on('data', (data) => { output += data })
  const ended = () => server.exitCode !== null || server.signalCode !== null
  const stop = () => new Promise((resolve) => {
    if (ended()) return resolve()
    server.once('exit', resolve)
    server.kill()
  })

  let last
  for (const end = Date.now() + 30_000; Date.now() < end;) {
    if (ended()) break
    // One request that gets stuck must not use up all the time.
    last = await fetch(`${address}/api/editor`, { signal: AbortSignal.timeout(5000) }).then(answer => answer.status, error => String(error.cause ?? error))
    if (last === 200) return { address, stop }
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  await stop()
  throw new Error(`The administration did not start (${last}).\n${output}`)
}

/** Returns what is to be done when the test is over. */
async function prepare(context, baseURL) {
  // Nothing leaves the machine: the notice about a new version asks npm.
  await context.route(url => url.protocol.startsWith('http') && url.origin !== baseURL, route => route.abort())
  // The administration outlives the test and remembers who was editing what.
  const files = new Set()
  context.on('request', (request) => {
    if (new URL(request.url()).pathname === '/api/editing') files.add(request.postDataJSON()?.file)
  })
  return async () => {
    for (const page of context.pages()) await page.close()
    for (const file of files) {
      for (const action of ['take', 'release']) {
        await context.request.post(`${baseURL}/api/editing`, { headers: { Origin: baseURL }, data: { file, window: 'cleaning-up', action } })
      }
    }
  }
}

export const test = base.extend({
  // One GitHub and one administration per worker; the repository is new for every test.
  instance: [async ({ browser }, use) => {
    const github = createFakeGithub()
    const { address, stop } = await startAdministration(await github.listen())
    try {
      // The sign-in is the real one, over the page and back.
      github.reset({ 'content/settings.yml': 'title: Test\n' })
      const signIn = async (login) => {
        github.signInAs(login)
        const page = await browser.newPage({ locale: 'en-US' })
        await page.goto(`${address}/login`)
        await page.getByRole('button', { name: 'Sign in with GitHub' }).click()
        await page.getByRole('heading', { name: 'Posts' }).first().waitFor()
        const session = await page.context().storageState()
        await page.close()
        return session
      }
      const session = await signIn('writer')
      await use({ github, address, session, colleague: await signIn('colleague') })
    } finally {
      await stop()
      await github.close()
    }
  }, { scope: 'worker', timeout: 60_000 }],

  baseURL: ({ instance }, use) => use(instance.address),
  // Only the cookies: what the browser keeps of a text belongs to one test.
  storageState: ({ instance }, use) => use({ cookies: instance.session.cookies, origins: [] }),

  context: async ({ context, baseURL }, use) => {
    const leave = await prepare(context, baseURL)
    await use(context)
    await leave()
  },

  /** A page of somebody else, signed in with an account of their own. */
  colleague: async ({ browser, instance, baseURL }, use) => {
    const context = await browser.newContext({ baseURL, locale: 'en-US', storageState: { cookies: instance.colleague.cookies, origins: [] } })
    const leave = await prepare(context, baseURL)
    await use(await context.newPage())
    await leave()
    await context.close()
  },

  /** The repository, with the settings and nothing else until the test adds to it. */
  github: async ({ instance }, use) => {
    const { github } = instance
    github.reset({ 'content/settings.yml': 'title: Test\n' })
    await use(github)
    expect(github.unknown, 'requests the fake GitHub does not know').toEqual([])
  },

  /** The screen of a post, by what a person sees on it. */
  editor: async ({ page, github }, use) => {
    const text = page.getByRole('group', { name: 'Text', exact: true })
    const editor = {
      text: text.locator('.ProseMirror'),
      source: text.getByRole('textbox', { name: 'Markdown source' }),
      unsaved: page.getByText('· unsaved', { exact: true }),
      button: name => page.getByRole('button', { name, exact: true }),
      tool: name => text.getByRole('button', { name, exact: true }),

      /** Puts a post into the repository and opens it. */
      async open(body, head) {
        github.reset({ 'content/settings.yml': 'title: Test\n', [POST]: postFile(body, head) })
        await page.goto('/post/2026-01-02-a-post')
        await text.waitFor()
      },
      /** What the file of the post says now. */
      file: () => github.text(POST),
      /** Waits until as many commits were made, and nothing is left to save. */
      async committed(count) {
        await expect.poll(() => github.log().length, { message: 'commits' }).toBe(count)
        await expect(editor.unsaved).toBeHidden()
      },
      /** Waits until the browser keeps a copy of the draft that holds these words. */
      async kept(words) {
        await expect.poll(() => page.evaluate(wanted => Object.values(localStorage).some(value => value.includes(wanted)), words), { message: 'copy in the browser' }).toBe(true)
      },
      /** The source says exactly this. For short texts: a long one is drawn only as far as it can be seen. */
      async reads(words) {
        await expect.poll(() => editor.source.locator('.cm-line').allTextContents().then(lines => lines.join('\n')), { message: 'source' }).toBe(words)
      },
      /** Types behind the text of the last paragraph. */
      async typeAtEnd(words) {
        await editor.text.locator('p').last().click()
        await page.keyboard.press('Control+End')
        await page.keyboard.type(words)
      }
    }
    await use(editor)
  }
})
