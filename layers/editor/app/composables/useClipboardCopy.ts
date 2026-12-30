/** Copies a text or a picture and says so, or that it did not work. */
export function useClipboardCopy() {
  const { t } = useNuxtApp().$i18n
  const toast = useToast()

  async function attempt(run: () => Promise<void>, title: string): Promise<boolean> {
    try {
      await run()
      toast.add({ id: 'copied', title, icon: 'i-lucide-check', color: 'success' })
      return true
    } catch {
      toast.add({ id: 'copied', title: t('editor.newTheme.notCopied'), icon: 'i-lucide-triangle-alert', color: 'error' })
      return false
    }
  }

  const copyText = (text: string, title: string) => attempt(() => navigator.clipboard.writeText(text), title)

  /**
   * The picture may still be on its way: some browsers allow copying only right
   * after the click, so they get the promise of it. PNG is what they all take.
   */
  const copyPicture = (picture: Promise<Blob>, title: string) =>
    attempt(() => navigator.clipboard.write([new ClipboardItem({ 'image/png': picture.then(asPng) })]), title)

  return { copyText, copyPicture }
}

async function asPng(picture: Blob): Promise<Blob> {
  if (picture.type === 'image/png') return picture
  const bitmap = await createImageBitmap(picture)
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0)
  bitmap.close()
  return await new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/png')
  })
}
