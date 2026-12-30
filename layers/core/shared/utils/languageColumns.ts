// The box of languages in two columns, once it gets long.

// Up to here one column is short enough.
const ONE_COLUMN = 6

/**
 * Sorts the languages by script, the Latin one first, and says how many stand
 * in the first column; 0 for a short list, which stays as it is.
 *
 * The columns part where the script changes, as long as they come out about
 * even. With eleven Latin names and three others that would hardly shorten
 * the box: then both columns get the same number, and the other scripts
 * stand together at the end of the second.
 */
export function languageColumns<T extends { name: string }>(links: readonly T[]): { links: T[], first: number } {
  if (links.length <= ONE_COLUMN) return { links: [...links], first: 0 }
  const isLatin = ({ name }: T) => /^\p{Script=Latin}/u.test(name)
  const latin = links.filter(isLatin)
  const others = links.filter(link => !isLatin(link))
  const half = Math.ceil(links.length / 2)
  const even = Math.max(latin.length, others.length) <= half + 1
  return { links: [...latin, ...others], first: even ? latin.length : half }
}
