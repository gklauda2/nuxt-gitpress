/**
 * Address of a page on the public site, for the links that leave the
 * administration ("View"). The administration serves no blog pages itself;
 * without a site address in the settings there is nowhere to send a reader.
 */
export async function usePublicAddress() {
  const settings = await useBlogSettings()
  const base = computed(() => {
    const url = settings.value.url?.trim().replace(/\/+$/, '') ?? ''
    return /^https?:\/\/[^/\s]+/i.test(url) ? url : undefined
  })
  return (path: string) => base.value ? `${base.value}${path.startsWith('/') ? path : `/${path}`}` : undefined
}
