import type { ComputedRef, Ref } from 'vue'

/** What the buttons of `EditorScreen.vue` say and do besides saving. */
export interface PublishActions {
  // The post or page is on the site, as far as it was saved.
  online: boolean
  // Nothing can be written at present, or somebody else decides.
  unpublishDisabled: boolean
  publishHint: string
  publishDisabled: boolean
  // What becomes of the work of somebody who may not publish.
  notice?: string
}

/**
 * Publishing a post or a page, as in WordPress: a draft is saved as one until
 * somebody publishes it; what is online is updated, or taken back to a draft.
 * `isDraft` of the draft on the screen always says what is saved.
 */
export function usePublishActions<T extends { isDraft: boolean }>({ draft, stored, session }: {
  draft: Ref<T>
  stored: Ref<unknown>
  session: Pick<ReturnType<typeof useDraftSession<T>>, 'save' | 'blocked' | 'blockedHint'>
}) {
  const { t } = useNuxtApp().$i18n
  const { mayPublish, owner } = usePublishRights()

  const online = computed(() => Boolean(stored.value) && !draft.value.isDraft)
  const actions: ComputedRef<PublishActions> = computed(() => ({
    online: online.value,
    // Who cannot publish it again does not take it from the site either.
    unpublishDisabled: session.blocked.value || !mayPublish.value,
    publishHint: session.blockedHint.value ?? (mayPublish.value ? t('editor.publishing.publishHint') : t('editor.publishing.onlyOwner', { owner: owner.value })),
    publishDisabled: session.blocked.value || !mayPublish.value,
    notice: mayPublish.value ? undefined : t(online.value ? 'editor.publishing.updateWaits' : 'editor.publishing.onlyOwner', { owner: owner.value })
  }))

  async function publish() {
    if (!actions.value.publishDisabled) await session.save({ isDraft: false } as Partial<T>)
  }
  async function unpublish() {
    if (!actions.value.unpublishDisabled) await session.save({ isDraft: true } as Partial<T>)
  }

  return { actions, publish, unpublish }
}
