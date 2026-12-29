import type { CategoryEntry } from '../../../core/shared/utils/categoryTree'
import { categoryRows, categoryTree } from '../../../core/shared/utils/categoryTree'
import { termSlug } from '../../../core/shared/utils/postRoute'

// What the fields for categories and tags of a post offer (TermField.vue).
// Two names are the same term when their slugs are.

/** What a post is filed under. */
export interface PostTerms {
  categories: string[]
  tags: string[]
}

export interface TermOption {
  name: string
  // Only categories: how deep in the tree, 0 at the top, and below which one.
  depth: number
  parent?: string
}

/** The categories as the tree has them; those only posts name come last. */
export function categoryOptions(entries: readonly CategoryEntry[], posts: ReadonlyArray<Pick<PostTerms, 'categories'>>, locale?: string): TermOption[] {
  return categoryRows(categoryTree(entries, posts, locale)).map(({ name, depth, parent }) => ({ name, depth, parent }))
}

/** The tags of all posts, the most used first: there can be thousands of them. */
export function tagOptions(posts: ReadonlyArray<Pick<PostTerms, 'tags'>>, locale?: string): TermOption[] {
  const found = new Map<string, { name: string, count: number }>()
  for (const { tags } of posts) {
    for (const [slug, name] of new Map(tags.map(tag => [termSlug(tag), tag]))) {
      if (!slug) continue
      const tag = found.get(slug)
      if (tag) tag.count++
      else found.set(slug, { name, count: 1 })
    }
  }
  return [...found.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, locale)).map(({ name }) => ({ name, depth: 0 }))
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

/** The options that contain what was typed, whatever the case and the accents; those that are it or begin with it first. */
export function matchingTerms(options: readonly TermOption[], search: string, limit = Infinity): TermOption[] {
  const wanted = plain(search)
  if (!wanted) return options.slice(0, limit)
  const slug = termSlug(search)
  const exact: TermOption[] = []
  const first: TermOption[] = []
  const others: TermOption[] = []
  for (const option of options) {
    const name = plain(option.name)
    if (name === wanted || (slug && termSlug(option.name) === slug)) exact.push(option)
    else if (name.startsWith(wanted)) first.push(option)
    else if (name.includes(wanted)) others.push(option)
  }
  return [...exact, ...first, ...others].slice(0, limit)
}

/** Whether what was typed names a term that is not there yet. */
export function isNewTerm(options: readonly TermOption[], selected: readonly string[], search: string): boolean {
  const slug = termSlug(search)
  return !!slug && ![...options.map(option => option.name), ...selected].some(name => termSlug(name) === slug)
}
