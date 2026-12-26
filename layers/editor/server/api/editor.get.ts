// What the editor in the browser has to know before anyone signed in:
// whether there is a repository to save to. Not which one.
export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return { configured: Boolean(editorRepository(event)) }
})
