/**
 * Why the screens cannot save, as a text; nothing if they can. Either the
 * administration is a demo, or nobody named a repository.
 */
export function useReadOnlyHint() {
  const { configured, demo } = useEditorSession()
  const { t } = useNuxtApp().$i18n

  return computed(() => {
    if (demo) return t('editor.demo.hint')
    return configured.value ? undefined : t('editor.post.saveHints.noRepository')
  })
}
