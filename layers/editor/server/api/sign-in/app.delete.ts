// Forgets the App this browser picked for a blog that is being set up.
export default defineEventHandler(async (event) => {
  requireNoApp(event)
  requireOwnOrigin(event)
  await forgetApp(event)
  await clearUserSession(event)
  return {}
})
