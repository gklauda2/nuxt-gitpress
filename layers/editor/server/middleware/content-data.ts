// The administration reads the posts and pages of the build from the data
// Nuxt Content serves under `/__nuxt_content/…`: all of them, drafts and
// their text included. Only someone signed in gets that data. An instance
// without a repository has no sign-in (it only shows what is in the build,
// on one's own machine) and stays open, see `openToEveryone`.
export default defineEventHandler(async (event) => {
  if (!event.path.includes('/__nuxt_content/')) return
  if (openToEveryone(event)) return
  await requireUserSession(event)
})
