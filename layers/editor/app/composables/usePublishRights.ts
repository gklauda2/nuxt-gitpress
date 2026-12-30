import { mayPublish as allowed, type PublishRights } from '../../shared/utils/publishRights'

// One question to the server for all screens that want to know.
let asking: Promise<void> | undefined

/**
 * Who may publish in this blog (`shared/utils/publishRights.ts`), and whether
 * the one who is signed in may. As long as the server has not answered, nobody
 * is told that they may not; it decides over every commit anyway.
 */
export function usePublishRights() {
  const { configured, signedIn, user } = useEditorSession()
  const committed = useCommitted()
  const { t } = useNuxtApp().$i18n
  const base = useRuntimeConfig().app.baseURL
  const state = useState<{ login: string, rights: PublishRights } | undefined>('editor-publish-rights', () => undefined)

  const login = computed(() => String((user.value as { login?: string } | null)?.login ?? ''))
  // Another account that signs in here has rights of its own.
  const rights = computed(() => state.value?.login === login.value ? state.value.rights : undefined)
  const mayPublish = computed(() => !rights.value || allowed(rights.value))
  const owner = computed(() => rights.value?.owner ?? '')

  function load(): Promise<void> {
    if (!configured.value || !signedIn.value || rights.value) return Promise.resolve()
    const asked = login.value
    asking ??= $fetch<PublishRights>(`${base}api/publishing`)
      .then((found) => { state.value = { login: asked, rights: found } })
      .catch(() => {})
      .finally(() => { asking = undefined })
    return asking
  }
  void load()

  /** Writes the setting as the owner, or releases what others changed. Throws with a message for the person at the screen. */
  async function write(body: { everyone: boolean, message: string } | { release: true, message: string }): Promise<PublishRights> {
    try {
      const { rights: next, commit } = await $fetch<{ rights: PublishRights, commit?: string }>(`${base}api/publishing`, { method: 'PUT', body })
      state.value = { login: login.value, rights: next }
      if (commit) committed.value = commit
      return next
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode
      throw new Error(t(status === 401 ? 'editor.errors.sessionExpired' : status === 403 ? 'editor.errors.forbidden' : status === 409 ? 'editor.errors.conflict' : 'editor.common.unknownError'), { cause: error })
    }
  }

  /** What follows a save: the site is built, stays as it is, or waits for the owner. */
  function afterSaving(visible = true): string {
    if (!visible) return t('editor.post.savedDraft')
    return mayPublish.value ? t('editor.post.savedDescription') : t('editor.publishing.waits', { owner: owner.value })
  }

  return { rights, mayPublish, owner, load, write, afterSaving }
}
