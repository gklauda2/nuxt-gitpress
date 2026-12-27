/** Whether an address of the site names a file (`/uploads/a.pdf`, `/feed.xml`), not a page. */
export function isFilePath(to: string): boolean {
  if (!to.startsWith('/') || to.startsWith('//')) return false
  const cut = to.search(/[?#]/)
  return /\.[a-z0-9]*[a-z][a-z0-9]*$/i.test(cut === -1 ? to : to.slice(0, cut))
}
