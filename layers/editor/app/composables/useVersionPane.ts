import type { Versions } from './useVersions'

/**
 * Where a version opens on a small screen, which shows only one column at a
 * time: it takes the place of the editor, and closing it leads back. The focus
 * goes along, so that it never stays on something that is gone.
 */
export function useVersionPane(versions: Pick<Versions, 'selected' | 'show' | 'close' | 'restore'>) {
  const pane = ref<'edit' | 'preview'>('edit')

  const focusOn = (id: string) => document.getElementById(id)?.focus()
  /** Whether the element with the focus was taken away or is out of sight. */
  function focusLost() {
    const active = document.activeElement as HTMLElement | null
    return !active || active === document.body || !active.getClientRects().length
  }

  async function openVersion(id: string) {
    void versions.show(id)
    pane.value = 'preview'
    await nextTick()
    if (focusLost()) focusOn('version-heading')
  }

  // Closed by whatever: the button, a restore or a save.
  watch(() => versions.selected, async (id, before) => {
    if (id || !before) return
    pane.value = 'edit'
    await nextTick()
    if (!focusLost()) return
    focusOn(`version-${before}`)
    if (focusLost()) focusOn('versions-toggle')
  })

  return { pane, openVersion, closeVersion: () => versions.close(), restoreVersion: () => void versions.restore() }
}
