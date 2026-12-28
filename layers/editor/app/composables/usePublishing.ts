/** The newest commit the administration wrote; `PublishStatus.vue` follows it. */
export const useCommitted = () => useState<string>('editor-committed', () => '')

/** Whether the way to the readers is shown in a dialog, and what for. */
export const usePublishDialog = () => useState<'look' | 'software' | undefined>('editor-publish-dialog', () => undefined)

/** The one notice about a build: first saved, then being built, then online. */
export const PUBLISH_NOTICE = 'publishing'
