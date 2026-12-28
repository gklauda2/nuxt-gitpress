// What the editor in the browser has to know before anyone signed in:
// whether there is a repository to save to (not which one), and how to sign in.
export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return { configured: Boolean(editorRepository(event)), signIn: signInMethod(event) }
})
