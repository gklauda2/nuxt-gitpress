import index from '#plainpress/post-index'

/** The posts as this instance was built with them (modules/post-index.ts), drafts included: only for those who signed in. */
export default defineEventHandler(async (event) => {
  await requireUserSession(event)
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return index
})
