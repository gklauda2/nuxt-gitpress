/** Whether an address of the site names a file (`/uploads/a.pdf`, `/feed.xml`), not a page. */
export function isFilePath(to: string): boolean {
  if (!to.startsWith('/') || to.startsWith('//')) return false
  const cut = to.search(/[?#]/)
  return /\.[a-z0-9]*[a-z][a-z0-9]*$/i.test(cut === -1 ? to : to.slice(0, cut))
}

/**
 * An address inside the site in its one form, with the closing slash:
 * `/about` → `/about/`, `/about#team` → `/about/#team`. Addresses of other
 * sites and of files (`/feed.xml`) stay as they are. A file is what ends in
 * a dot and an extension with a letter in it: `/12/release-2.0` is a page.
 */
export function sitePath(to: string): string {
  if (!to.startsWith('/') || to.startsWith('//')) return to
  const cut = to.search(/[?#]/)
  const path = cut === -1 ? to : to.slice(0, cut)
  if (path.endsWith('/') || /\.[a-z0-9]*[a-z][a-z0-9]*$/i.test(path)) return to
  return `${path}/${to.slice(path.length)}`
}

/** The full address of a page where the site has one, its path otherwise. */
export function canonicalAddress(base: string | undefined, path: string): string {
  return base ? new URL(path, base).href : path
}

/** The address of a feed, by the folder of the language: `/feed.xml`, `/en/feed.xml`. */
export const feedPath = (folder: string) => (folder ? `/${folder}/feed.xml` : '/feed.xml')

/** The address a blog is reached under, without a slash at its end; nothing if it is not usable. */
export function siteBase(url: string | undefined): string | undefined {
  const base = url?.trim().replace(/\/+$/, '')
  return base && /^https?:\/\/[^/\s?#]+$/i.test(base) ? base : undefined
}

/** Where the Markdown of a page lies: `/12/my-post/` → `/12/my-post.md`, the home page → `/index.md`. */
export function markdownPath(path: string): string {
  const plain = path.replace(/\/+$/, '')
  return plain ? `${plain}.md` : '/index.md'
}
