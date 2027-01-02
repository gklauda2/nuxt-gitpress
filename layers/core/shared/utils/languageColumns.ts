// The box of languages in two columns, once it gets long.

// Up to here one column is short enough.
const ONE_COLUMN = 6

/**
 * How many of the languages stand in the first column; 0 for a short list,
 * which stays in one. They keep the order the blog gives them, and both
 * columns get the same number, or the first one more.
 */
export function languageColumns(count: number): number {
  return count > ONE_COLUMN ? Math.ceil(count / 2) : 0
}
