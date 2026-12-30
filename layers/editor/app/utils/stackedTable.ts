// On a narrow screen the tables of the administration show the fields of a row
// below one another: side by side they would only fit by scrolling sideways.
// The head of the table is gone there, so a cell that does not speak for
// itself names its field (CellLabel.vue).
export const stackedTable = {
  base: 'max-md:block',
  thead: 'max-md:hidden',
  tbody: 'max-md:block max-md:[&>tr]:grid max-md:[&>tr]:grid-cols-[auto_minmax(0,1fr)]',
  tr: 'max-md:items-center max-md:py-3',
  td: 'max-md:col-span-full max-md:py-1 max-md:wrap-anywhere max-md:whitespace-normal',
  loading: 'p-0 max-md:col-span-full',
  empty: 'max-md:col-span-full'
}
