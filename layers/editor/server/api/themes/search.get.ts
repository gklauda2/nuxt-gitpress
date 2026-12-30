/** The free themes of the WordPress directory that match a word; without one, the popular ones. */
export default defineEventHandler(async (event): Promise<{ themes: WordpressTheme[], pages: number }> => {
  await requireEditor(event)
  const { q, page } = getQuery(event)
  const words = String(q ?? '').trim().slice(0, 100)
  const answer = await askDirectory('query_themes', {
    ...(words ? { search: words } : { browse: 'popular' }),
    'page': String(Math.min(Math.max(Math.trunc(Number(page)) || 1, 1), 100)),
    'per_page': '12',
    'fields][active_installs': '1',
    'fields][description': '0'
  })
  const { themes, info } = answer as { themes?: unknown, info?: { pages?: unknown } }
  return {
    themes: (Array.isArray(themes) ? themes : []).map(wordpressTheme).filter(theme => theme !== undefined),
    pages: Number(info?.pages) || 0
  }
})
