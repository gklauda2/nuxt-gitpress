import type { LoadPage, PostCardItem } from './usePosts'

// How far a list was unfolded is kept in the entry of the browser's history,
// where the router keeps the scroll position too: the way back from a post
// leads to the same posts at the same place, and a click on the menu to a
// list that starts anew.
interface ListEntry {
  /** The last page that was added. */
  listPage?: number
  /** Where the reader was when they left the site or loaded it again. */
  listTop?: number
}

const readEntry = (): ListEntry => history.state ?? {}
const writeEntry = (entry: ListEntry) => history.replaceState({ ...history.state, ...entry }, '')

/**
 * Scrolls to a place and holds it until the texts of the posts above have come
 * up and the page keeps its height, or the reader goes on by themselves.
 */
async function settleAt(top: number, isHere: () => boolean) {
  let height = 0
  const moves = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
  const taken = new AbortController()
  for (const move of moves) window.addEventListener(move, () => taken.abort(), { passive: true, signal: taken.signal })
  for (let frame = 0, still = 0; frame < 60 && still < 5 && isHere() && !taken.signal.aborted; frame++) {
    window.scrollTo({ top, behavior: 'instant' })
    await new Promise(resolve => requestAnimationFrame(resolve))
    still = document.documentElement.scrollHeight === height ? still + 1 : 0
    height = document.documentElement.scrollHeight
  }
  taken.abort()
}

/**
 * The posts below those of page `first`, for a list that grows by a page at a
 * time (`pagination: more` in the settings). `count` is the number of pages.
 */
export async function useGrowingList({ first, count, load }: { first: number, count: number, load: LoadPage }) {
  const added = shallowRef<PostCardItem[]>([])
  const reached = ref(first)
  const loading = ref(false)

  // Somebody may go on to another page while posts are loading, and this list
  // is there until that page has come up. Nothing of it may reach the other one.
  // A link to a place on the page leaves the list where it is.
  const path = import.meta.client ? window.location.pathname : ''
  let gone = false
  onBeforeUnmount(() => {
    gone = true
  })
  const isHere = () => !gone && window.location.pathname === path

  async function unfoldTo(page: number) {
    if (loading.value || page <= reached.value) return
    loading.value = true
    try {
      const pages = await Promise.all(Array.from({ length: page - reached.value }, (_, index) => load(reached.value + 1 + index)))
      added.value = [...added.value, ...pages.flat()]
      reached.value = page
    }
    finally {
      loading.value = false
    }
  }

  /** Adds the next page. Fails if it cannot be had. */
  async function more() {
    if (loading.value) return
    await unfoldTo(reached.value + 1)
    if (isHere()) writeEntry({ listPage: reached.value })
  }

  if (import.meta.client) {
    // The router keeps the place while the reader stays on the site, and the
    // browser only as far down as the list went before it was unfolded.
    // Noted when the page comes to rest: what is written while it is left is lost.
    let rest: ReturnType<typeof setTimeout> | undefined
    const keepPlace = () => {
      clearTimeout(rest)
      if (reached.value > first) rest = setTimeout(() => {
        if (isHere()) writeEntry({ listPage: reached.value, listTop: window.scrollY })
      }, 200)
    }
    onMounted(() => window.addEventListener('scroll', keepPlace, { passive: true }))
    onBeforeUnmount(() => {
      clearTimeout(rest)
      window.removeEventListener('scroll', keepPlace)
    })

    const { listPage = 0, listTop = 0 } = readEntry()
    const before = Math.min(listPage, count)
    if (before > first) {
      // A list that cannot be unfolded again is one that starts anew.
      const again = () => unfoldTo(before).catch(() => {})
      // The page just loaded has to come up as it was built.
      if (useNuxtApp().isHydrating) {
        onMounted(async () => {
          // The browser starts at the top, or at the end of the short list. Who has
          // scrolled on since stays there.
          const end = document.documentElement.scrollHeight - window.innerHeight
          const start = window.scrollY
          const untouched = !start || Math.abs(start - Math.min(listTop, end)) < 2
          await again()
          await nextTick()
          if (untouched && isHere() && Math.abs(window.scrollY - start) < 2) await settleAt(listTop, isHere)
        })
      }
      // Before the page is shown, so that the router finds the place to scroll to.
      else await again()
    }
  }

  return { added, reached, loading, more, isHere }
}
