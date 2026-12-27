/**
 * Whether a path leads to a screen of the editor and nowhere else: it starts
 * with one slash, and has nothing in it a browser would drop or read as part
 * of a host. A tab or a line break is dropped by browsers, which turns
 * `/<tab>/example.org` into the address of another site.
 */
export function isInternalPath(path: string): boolean {
  // eslint-disable-next-line no-control-regex
  return /^\/(?![/\\])[^\\\s\u0000-\u001f\u007f]*$/.test(path)
}
