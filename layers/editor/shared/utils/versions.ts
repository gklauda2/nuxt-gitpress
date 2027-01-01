import type { PageDraft, PostDraft } from '../../../core/shared/utils/previewMessage'

// The earlier versions of a post or a page. Every save is a commit, so the
// repository has them all; nothing is stored for this.

/** What changed in the details of a post or page: the name of the field, and its value as text. */
export interface FieldChange {
  field: string
  before: string
  after: string
}

/** A file a commit touched, as GitHub names it. */
export interface CommitFile {
  filename: string
  status: string
  previous_filename?: string
}

/**
 * The name a file had before the commit that brought it. GitHub recognizes a
 * rename by the content; where the text changed too much with it, the one file
 * that left the same folder in the same commit is the one.
 */
export function previousPath(files: readonly CommitFile[], path: string): string | undefined {
  const folder = path.slice(0, path.lastIndexOf('/') + 1)
  const inFolder = (name: string) => name.startsWith(folder) && !name.slice(folder.length).includes('/') && name.endsWith('.md')

  const own = files.find(file => file.filename === path)
  if (own?.status === 'renamed') return own.previous_filename && inFolder(own.previous_filename) ? own.previous_filename : undefined
  if (own?.status !== 'added') return undefined

  const here = files.filter(file => inFolder(file.filename))
  const gone = here.filter(file => file.status === 'removed')
  return gone.length === 1 && here.length === 2 ? gone[0]?.filename : undefined
}

/**
 * The other way round: the name a file got in the commit that took the old one
 * away; `null` if that commit deleted it, `undefined` if it cannot be told.
 */
export function nextPath(files: readonly CommitFile[], path: string): string | null | undefined {
  const folder = path.slice(0, path.lastIndexOf('/') + 1)
  const here = files.filter(file => file.filename.startsWith(folder) && !file.filename.slice(folder.length).includes('/') && file.filename.endsWith('.md'))
  const renamed = here.find(file => file.status === 'renamed' && file.previous_filename === path)
  if (renamed) return renamed.filename
  if (files.find(file => file.filename === path)?.status !== 'removed') return undefined
  const come = here.filter(file => file.status === 'added')
  if (!come.length) return null
  return come.length === 1 && here.length === 2 ? come[0]?.filename : undefined
}

// What an older version does not bring back: where the post stands and
// whether it is online are decisions of today, and another date or slug would
// change the address.
const POST_KEEPS = ['postId', 'date', 'slug', 'addressSlug', 'isDraft', 'featured', 'pinned'] as const
const PAGE_KEEPS = ['slug', 'addressSlug', 'isDraft'] as const

function keep<T extends object>(current: T, version: T, fields: readonly (keyof T)[]): T {
  const result = JSON.parse(JSON.stringify(version)) as T
  for (const field of fields) result[field] = current[field]
  return result
}

/** The post as it is, with the text and details of an earlier version. */
export function restoredPost(current: PostDraft, version: PostDraft): PostDraft {
  return keep(current, version, POST_KEEPS)
}

export function restoredPage(current: PageDraft, version: PageDraft): PageDraft {
  return keep(current, version, PAGE_KEEPS)
}

/** The details in which two versions differ. The text is compared on its own. */
export function changedFields<T extends object>(before: T | null, after: T): FieldChange[] {
  const text = (value: unknown) => Array.isArray(value) ? value.join(', ') : typeof value === 'boolean' ? (value ? '✓' : '') : String(value ?? '')
  return (Object.keys(after) as Array<keyof T & string>)
    .filter(field => field !== 'markdown' && field !== 'postId')
    .map(field => ({ field, before: before ? text(before[field]) : '', after: text(after[field]) }))
    .filter(change => change.before !== change.after)
}
