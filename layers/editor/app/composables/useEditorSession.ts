/**
 * Sign-in of the editor: via GitHub, with a session on the server. The token
 * stays there; the browser talks to the proxy `/api/github`.
 */
export function useEditorSession() {
  const config = useRuntimeConfig().public.editor
  // The path the administration lives under (`/admin/`), `/` otherwise.
  const base = useRuntimeConfig().app.baseURL
  const { loggedIn, user, clear } = useUserSession()
  const { t } = useNuxtApp().$i18n

  // Without a repository there is nowhere to save to. The server says
  // whether there is one (plugins/editor-state.client.ts), never which.
  const configured = useState('editor-configured', () => true)
  // Built to be tried out: everything can be changed, nothing is saved.
  const demo = config.demo === true
  const signedIn = computed(() => loggedIn.value)
  const target = computed(() => ({ repository: REPOSITORY_ALIAS, branch: config.branch }))

  const committed = useCommitted()

  function client() {
    return createGithubClient(`${base}api/github`, {
      unreachable: t('editor.github.unreachable'),
      queryFailed: t('editor.github.queryFailed'),
      changedElsewhere: t('editor.errors.conflict')
    }, (sha) => { committed.value = sha })
  }

  async function signOut() {
    await clear()
  }

  return { config, configured, demo, signedIn, user, target, client, signOut }
}
