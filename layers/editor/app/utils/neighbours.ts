/**
 * What comes before and after an item in the order on show. It does not go
 * round: at either end there is nothing further.
 */
export function neighboursOf<T extends { path: string }>(items: readonly T[], path: string | undefined): { previous?: T, next?: T } {
  const at = items.findIndex(item => item.path === path)
  return at < 0 ? {} : { previous: items[at - 1], next: items[at + 1] }
}
