import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createResolver } from 'nuxt/kit'
import { namesFormer } from './shared/utils/softwareMove'

const { resolve } = createResolver(import.meta.url)

// The software this instance is built from. The administration shows the
// version beside the logo, compares it with the newest published one and
// offers to update (`useSoftwareUpdate`). Without a name it does not ask: a
// checkout of the software under development has nothing to compare.
function softwarePackage(): { name: string, version: string, releaseNotes: string, changelog: string } {
  const none = { name: '', version: '', releaseNotes: '', changelog: '' }
  const installed = /[\\/]node_modules[\\/]/.test(resolve('.'))
  try {
    const manifest = JSON.parse(readFileSync(resolve('../../package.json'), 'utf8')) as { name?: string, version?: string, repository?: { url?: string } }
    // Where the changes of every version are listed, for the notice about a new one.
    const repository = /https:\/\/github\.com\/([\w.-]+\/[\w-]+)/.exec(manifest.repository?.url ?? '')?.[1]
    return {
      name: installed ? manifest.name ?? '' : '',
      version: manifest.version ?? '',
      releaseNotes: repository ? `https://github.com/${repository}/blob/main/CHANGELOG.md` : '',
      // The same as text, from an address that answers a script of another site.
      changelog: repository ? `https://raw.githubusercontent.com/${repository}/main/CHANGELOG.md` : ''
    }
  }
  catch {
    return none
  }
}
const software = softwarePackage()

// A blog from before the software was renamed asks for it by its old name; the
// administration offers to replace that (`useSoftwareUpdate`).
function asksForFormerName(): boolean {
  try {
    return namesFormer(readFileSync(join(process.cwd(), 'package.json'), 'utf8'))
  }
  catch {
    return false
  }
}

// Site and administration in one project (scripts/one-project.mjs): the build
// already knows what an instance of its own is told by variables.
const oneProject = process.env.BLOG_ONE_PROJECT === '1'

// An administration for everyone to try out: `plainpress build … --demo`. It has
// no repository, whatever else is set, so there is nowhere to save to.
const demo = process.env.BLOG_DEMO === '1'

// The GitHub App of the sign-in, written into the repository of the blog by
// the administration when it was set up (server/utils/githubApp.ts). Variables
// of the instance win. Nuxt is started in the folder of the blog.
interface App { clientId: string, name: string, clientSecret: string, hosts: string[] }
const noApp: App = { clientId: '', name: '', clientSecret: '', hosts: [] }
function chosenApp(): App {
  // Whoever names another App in a variable means that one alone.
  if (process.env.NUXT_OAUTH_GITHUB_CLIENT_ID) return noApp
  try {
    return { ...noApp, ...JSON.parse(readFileSync(join(process.cwd(), 'github-app.json'), 'utf8')) as Partial<App> }
  }
  catch {
    return noApp
  }
}
const app = demo ? noApp : chosenApp()

// The editor, with a small server part for the sign-in via GitHub. It is the
// whole of the administration: the pages of the blog are not part of it.
// The public site is built without this layer; the administration is an
// instance of its own (see `extends` in the project).
export default defineNuxtConfig({
  modules: ['nuxt-auth-utils'],

  // Nuxt Content keeps what it read of every file between runs. The public
  // build empties the raw text and the drafts while reading
  // (`layers/core/modules/public-content.ts`), so the administration keeps a
  // file of its own: sharing one, the editor of a blog that was built on the
  // same machine opened every post without its text.
  content: {
    _localDatabase: { type: 'sqlite', filename: '.data/content/admin.sqlite' }
  },

  // Texts of the editor, merged with those of the core layer.
  i18n: {
    locales: [
      { code: 'en', file: 'en.json' },
      { code: 'de', file: 'de.json' },
      { code: 'fr', file: 'fr.json' },
      { code: 'it', file: 'it.json' },
      { code: 'es', file: 'es.json' },
      { code: 'nl', file: 'nl.json' },
      { code: 'pl', file: 'pl.json' },
      { code: 'pt', file: 'pt.json' },
      { code: 'sv', file: 'sv.json' },
      { code: 'cs', file: 'cs.json' },
      { code: 'ar', file: 'ar.json' },
      { code: 'tr', file: 'tr.json' },
      { code: 'ro', file: 'ro.json' },
      { code: 'he', file: 'he.json' },
      { code: 'ja', file: 'ja.json' },
      { code: 'zh', file: 'zh.json' },
      { code: 'zh-hant', file: 'zh-hant.json' },
      { code: 'ko', file: 'ko.json' },
      { code: 'ru', file: 'ru.json' },
      { code: 'uk', file: 'uk.json' },
      { code: 'el', file: 'el.json' },
      { code: 'pt-br', file: 'pt-br.json' }
    ]
  },

  css: [resolve('./app/assets/css/editor.css')],

  // The administration can be light or dark, as its user likes it; the blog
  // itself has one fixed look (see the core), and so has the preview of it.
  ui: {
    colorMode: true
  },

  // Nobody shares a link into the administration: no pictures for sharing.
  shareImages: { enabled: false },

  runtimeConfig: {
    // On the server only. Otherwise NUXT_APP_SECRET, see docs/setup.md.
    ...(oneProject && process.env.BLOG_APP_SECRET ? { appSecret: process.env.BLOG_APP_SECRET } : {}),
    editor: {
      // The server's own word for it: no variable at run time ends a demo.
      demoBuild: demo,
      // Under the address of the blog nothing is open for want of a repository.
      closedWithoutRepository: oneProject && !demo,
      // GitHub repository of the blog as `owner/name`: NUXT_EDITOR_REPOSITORY.
      // Empty means: the editor shows the posts from the build and cannot
      // save. Kept on the server, so that the administration does not tell
      // a visitor where the blog is kept (server/utils/editorRepository.ts).
      repository: (oneProject && process.env.BLOG_REPOSITORY) || '',
      // GitHub accounts that may sign in, separated by commas. Empty: every
      // account with write permission on the repository. NUXT_EDITOR_ALLOWED_USERS
      allowedUsers: '',
      // For the sign-in by code (server/utils/deviceSignIn.ts): the name of the
      // GitHub App in github.com/apps/<name>, so that the administration can
      // lead to where it is installed. NUXT_EDITOR_APP_NAME
      appName: app.name,
      // The hosts GitHub leads back to after the sign-in, from the same file.
      appHosts: app.hosts,
      // An App that serves every blog that wants it: its client ID and name.
      // A new blog can then choose between this one and one of its own.
      sharedApp: { clientId: '', name: '' },
      // Vercel makes a difference between the owner of a blog and the others
      // who write (shared/utils/publishRights.ts). NUXT_EDITOR_ON_VERCEL
      onVercel: !!process.env.VERCEL,
      // Only a test changes these addresses.
      deviceURL: 'https://github.com/login/device/code',
      githubURL: 'https://github.com'
    },
    // The GitHub App of the sign-in: NUXT_OAUTH_GITHUB_CLIENT_ID and
    // NUXT_OAUTH_GITHUB_CLIENT_SECRET. Without a secret the sign-in goes by a
    // code the user enters at GitHub; the App must allow that ("Enable Device
    // Flow"). Only a test changes the addresses.
    oauth: {
      github: {
        clientId: app.clientId,
        clientSecret: app.clientSecret,
        authorizationURL: 'https://github.com/login/oauth/authorize',
        tokenURL: 'https://github.com/login/oauth/access_token',
        apiURL: 'https://api.github.com'
      }
    },
    public: {
      // The themes the settings offer, filled while the administration is
      // built (modules/themes.ts).
      themes: [],
      defaultTheme: '',
      editor: {
        githubURL: 'https://github.com',
        branch: 'main',
        // Content folder of the project, seen from the root of the repository.
        contentPath: 'content',
        // Folder of the public files; the media library stores images in it
        // under uploads/<year>/<month>/.
        publicPath: 'public',
        // Says so on every screen, see `useReadOnlyHint`.
        demo,
        // The blog is served under the same address as the administration.
        sameHost: oneProject,
        // Filled in while building, see `softwarePackage` above.
        softwareName: software.name,
        softwareVersion: software.version,
        formerName: asksForFormerName(),
        releaseNotes: software.releaseNotes,
        changelog: software.changelog
      }
    }
  },

  // The AVIF encoder ships a WebAssembly file; Vite's dependency pre-bundling
  // in dev mode would lose its path. Tailwind runs in the browser for the
  // preview of a new theme only; found that late, Vite would reload the page.
  vite: {
    optimizeDeps: {
      include: ['tailwindcss'],
      exclude: ['@jsquash/avif']
    }
  },

  // The administration belongs in no search engine and runs in the browser
  // only. Its screens used to live under /admin: those addresses lead on.
  // The administration is not for search engines. Said three times, because
  // each way has a gap: the header below is missing where a host serves the
  // page as a plain file, the pages say it only once their script ran, and
  // this line is in the page as it is delivered, the error page included.
  app: {
    head: { meta: [{ name: 'robots', content: 'noindex, nofollow' }] }
  },

  routeRules: {
    '/**': { ssr: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } },
    '/admin': { redirect: '/' },
    '/admin/**': { redirect: '/**' }
  },

  hooks: {
    // The pages of the blog belong to the public site, which is another
    // instance. Here only the screens of the editor are addresses; the
    // preview shows a post with the components of the blog, without a route.
    'pages:resolved'(pages) {
      const own = resolve('./app/pages').replace(/\\/g, '/')
      const kept = pages.filter(page => page.file?.replace(/\\/g, '/').startsWith(own))
      pages.splice(0, pages.length, ...kept)
    },
    // Nothing is written in advance.
    'nitro:config'(config) {
      // For the setup of a new blog (server/utils/githubApp.ts).
      config.virtual = {
        ...config.virtual,
        '#blog/update-workflow': `export default ${JSON.stringify(readFileSync(resolve('../../template/.github/workflows/update.yml'), 'utf8'))}`
      }
      config.prerender = { ...config.prerender, crawlLinks: false, routes: [] }
      // Nor the data of Nuxt Content, which holds every draft: written in
      // advance it would be a file of the host that anyone can fetch, past the
      // sign-in in front of it (`server/middleware/content-data.ts`).
      for (const [route, rule] of Object.entries(config.routeRules ?? {})) {
        if (route.startsWith('/__nuxt_content/')) rule.prerender = false
      }
    }
  },

  compatibilityDate: '2026-01-01'
})
