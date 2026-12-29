/** What the lists of the administration show of a post. */
export interface IndexedPost {
  postId: number
  title: string
  date: string
  categories: string[]
  tags: string[]
  pinned: boolean
  featured: boolean
  isDraft: boolean
}

/** The posts as the build of the administration found them, by `postIndexKey`. */
export type PostIndex = Record<string, IndexedPost>

/** File name and checksum: a post found under it has not changed since. */
export function postIndexKey(stem: string, sha: string): string {
  return `${stem}:${sha}`
}
