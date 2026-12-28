// What the editor in the browser has to know before anyone signed in:
// whether there is a repository to save to (not which one), and how to sign in.
export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  // Closed for want of a repository: the sign-in says so instead of beginning.
  const incomplete = !editorRepository(event) && !openToEveryone(event)
  return { configured: !openToEveryone(event), incomplete, signIn: signInMethod(event) }
})
