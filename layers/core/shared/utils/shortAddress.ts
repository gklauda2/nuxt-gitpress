// WordPress answers to the number of a post alone as well: `/123/` for
// `/123/my-post/`, and `/?p=123`, which it hands out as the short link.

/** Whether the addresses of the posts are the number and one more part, `/%post_id%/%postname%/`. */
export function hasShortAddresses(pattern: string): boolean {
  return /^\/%post_id%\/[^/]+\/?$/.test(pattern)
}

/** The page that sends a reader on, as the static build writes it for a redirect. */
export function forwardingPage(target: string): string {
  const address = target.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="robots" content="noindex"><link rel="canonical" href="${address}"><meta http-equiv="refresh" content="0; url=${address}"></head><body><a href="${address}">${address}</a></body></html>\n`
}
