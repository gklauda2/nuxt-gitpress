// Tells the editors when a newer version of the software is published than
// the administration runs, and updates it at the push of a button.
//
// The build notes the name and version of the package it used (see the
// `nuxt.config.ts` of this layer). The browser asks the npm registry for the
// newest one; that needs no sign-in. The answer is kept for a while, so that
// moving through the administration does not ask again.
//
// The button raises the version in the `package.json` of the blog: a commit
// like any other save. The host builds both the public site and the
// administration for that file, each with the new version.

const CHECK_KEY = 'blog:software-check'
const STARTED_KEY = 'blog:software-update'
const CHECK_EVERY_MS = 30 * 60 * 1000
const VERSION = /^\d+\.\d+\.\d+$/
const PACKAGE_NAME = /^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/

interface StoredCheck {
  version: string
  at: number
}

function read<T>(key: string): T | undefined {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') ?? undefined
  }
  catch {
    return undefined
  }
}

function store(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value))
  }
  catch {
    // Without storage the check simply runs again.
  }
}

/** Newest published version; nothing when the registry cannot be asked. */
async function latestVersion(name: string): Promise<string | undefined> {
  const known = read<StoredCheck>(CHECK_KEY)
  if (known && Date.now() - known.at < CHECK_EVERY_MS) return known.version
  try {
    const response = await fetch(`https://registry.npmjs.org/${name}/latest`)
    if (!response.ok) return undefined
    const version = String((await response.json() as { version?: unknown }).version ?? '')
    // Pre-releases are nothing a blog is moved to on its own.
    if (!VERSION.test(version)) return undefined
    store(CHECK_KEY, { version, at: Date.now() })
    return version
  }
  catch {
    return undefined
  }
}

export function useSoftwareUpdate() {
  const { config, configured, signedIn, target, client } = useEditorSession()
  const { t } = useNuxtApp().$i18n
  const blogText = useBlogText()
  const toast = useToast()
  const publishDialog = usePublishDialog()
  const { mayPublish, afterSaving } = usePublishRights()

  const name = String(config.softwareName ?? '')
  // The version whose news are shown (`SoftwareNews.vue`), or nothing.
  const news = useState<string | undefined>('editor-software-news', () => undefined)
  // The file lies next to the content folder, at the root of the blog.
  const path = [...String(config.contentPath).split('/').slice(0, -1), 'package.json'].join('/')

  /** Whether it went well; what went wrong is said here. */
  async function update(latest: string): Promise<boolean> {
    try {
      const file = await client().getFile(target.value, path)
      const manifest = JSON.parse(file?.text ?? '') as { dependencies?: Record<string, string> }
      if (!file || !manifest.dependencies?.[name]) throw new Error('The blog does not name the software as a dependency.')
      manifest.dependencies[name] = `^${latest}`
      await client().putFile(target.value, path, `${JSON.stringify(manifest, null, 2)}\n`, blogText('editor.commit.softwareUpdated'), file.sha)
      store(STARTED_KEY, latest)
      if (mayPublish.value) publishDialog.value = 'software'
      else toast.add({ title: t('editor.post.saved'), description: afterSaving(), color: 'success', icon: 'i-lucide-check' })
      return true
    }
    catch {
      toast.add({
        title: t('editor.update.failed'),
        description: t('editor.update.failedHint'),
        icon: 'i-lucide-triangle-alert',
        color: 'error',
        duration: 0
      })
      return false
    }
  }

  /** Looks for a newer version once and says so; silent when there is none or it cannot tell. */
  async function check() {
    if (!configured.value || !signedIn.value) return
    const current = String(config.softwareVersion ?? '')
    if (!VERSION.test(current) || !PACKAGE_NAME.test(name)) return

    const latest = await latestVersion(name)
    // An update that was started here is on its way: no second notice for it.
    if (!latest || !isNewerVersion(latest, current) || read<string>(STARTED_KEY) === latest) return

    toast.add({
      title: t('editor.update.title', { version: latest }),
      description: t('editor.update.description'),
      icon: 'i-lucide-refresh-cw',
      color: 'info',
      duration: 0,
      actions: [
        {
          label: t('editor.update.action'),
          // The click takes the notice away; after a failure it is needed again.
          onClick: async () => {
            if (!await update(latest)) void check()
          }
        },
        ...(config.changelog
          ? [{
              label: t('editor.update.whatsNew'),
              color: 'neutral' as const,
              variant: 'outline' as const,
              onClick: () => {
                news.value = latest
              }
            }]
          : [])
      ]
    })
  }

  return { check, update, news }
}
