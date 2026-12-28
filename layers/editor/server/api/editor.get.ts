// What the editor in the browser has to know before anyone signed in:
// whether there is a repository to save to (not which one), and how to sign in.
export default defineEventHandler((event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  // Closed for want of a repository: the sign-in says so instead of beginning.
  const incomplete = !editorRepository(event) && !openToEveryone(event)
  const chosen = chosenApp(event)
  const shared = sharedApp(event)
  return {
    configured: !openToEveryone(event),
    incomplete,
    signIn: signInMethod(event),
    // Being set up in this browser: which kind of App was picked, if any,
    // and whether there is a shared one to pick.
    chosen: chosen ? (chosen.clientId === shared?.clientId ? 'shared' as const : 'own' as const) : undefined,
    shared: !!shared
  }
})
