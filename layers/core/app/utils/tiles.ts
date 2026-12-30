/**
 * Puts tiles of different heights close together. The rows of the grid become
 * a pixel or a few high, and each tile spans as many as it needs: the browser then puts
 * every tile into the first column with room, from the start of the line to its
 * end. The newest posts stay on top, which columns of text (`columns-3`) would
 * not give, and the order of the page is untouched for the keyboard and a screen
 * reader. Without it the tiles stand in rows with room below the short ones.
 *
 * The source of this function is also written into the page (see
 * composables/useTiles.ts), so it must not use anything from outside itself.
 */
export function arrangeTiles(grid: HTMLElement | null) {
  if (!grid) return
  const items = Array.from(grid.children) as HTMLElement[]
  const style = getComputedStyle(grid)
  // One column needs no help, and the plain grid keeps its own gap there.
  const tiled = style.gridTemplateColumns.split(' ').length > 1
  const gap = parseFloat(style.columnGap) || 0
  // All heights are read before anything is written, so that the page is laid out once.
  const heights = items.map(item => item.getBoundingClientRect().height + gap)
  // Firefox ends a grid after 10,000 rows and puts what is left on top of each
  // other there: a long list gets higher rows, so that it stays below that.
  const row = Math.ceil(heights.reduce((sum, height) => sum + height, 0) / 9000) || 1
  grid.style.gridAutoRows = tiled ? `${row}px` : ''
  grid.style.rowGap = tiled ? '0' : ''
  // A tile stretched to its rows would grow by the gap with every measurement.
  grid.style.alignItems = tiled ? 'start' : ''
  items.forEach((item, index) => {
    item.style.gridRowEnd = tiled ? `span ${Math.ceil(heights[index]! / row)}` : ''
  })
}
