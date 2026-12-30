import { arrangeTiles } from '../utils/tiles'

/**
 * Closes the gaps between the tiles of a list (`blog.postTiles`). The grid
 * itself, its columns and its gap come from the theme.
 */
export function useTiles(grid: Readonly<Ref<HTMLElement | null>>) {
  // A static page starts its scripts late (see server/plugins/late-scripts.ts),
  // and the tiles would jump in front of the reader. So the page arranges them
  // by itself, before it is drawn for the first time, and again when its fonts
  // have arrived or the window has changed.
  if (import.meta.server) {
    useHead({
      script: [{ key: 'tiles', tagPosition: 'bodyClose', innerHTML: `(function(a){function r(){a(document.querySelector('[data-tiles]'))}r();addEventListener('resize',r);document.fonts&&document.fonts.ready.then(r)})(${arrangeTiles.toString()})` }]
    })
  }

  // From then on fonts, images and the width of the window change the height of a tile.
  let observer: ResizeObserver | undefined
  function observe() {
    observer?.disconnect()
    const element = grid.value
    if (!element) return
    // At once: arranged by the observer only, they would be drawn in rows first.
    arrangeTiles(element)
    observer = new ResizeObserver(() => arrangeTiles(element))
    observer.observe(element)
    for (const item of element.children) observer.observe(item)
  }
  onMounted(observe)
  // Other posts in the same list.
  onUpdated(observe)
  onBeforeUnmount(() => observer?.disconnect())
}
