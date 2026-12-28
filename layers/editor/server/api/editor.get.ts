// What the editor in the browser has to know before anyone signed in:
// whether there is a repository to save to (not which one), and how to sign in.
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  // Closed for want of a repository: the sign-in says so instead of beginning.
  const incomplete = !editorRepository(event) && !openToEveryone(event)
  const chosen = await chosenApp(event)
  const app = await githubApp(event)
  const shared = sharedApp(event)
  const install = chosen?.clientSecret ? await installAddress(event) : undefined
  const known = knowsHost(event, app)
  const settings = await switchAddress(event)
  return {
    configured: !openToEveryone(event),
    incomplete,
    signIn: await signInMethod(event),
    // Being set up in this browser: which kind of App was picked, if any,
    // and whether there is a shared one to pick.
    chosen: chosen ? (chosen.clientId === shared?.clientId ? 'shared' as const : 'own' as const) : undefined,
    shared: !!shared,
    // Where the App made just now is given access to the repository.
    install,
    // The blog has a new address GitHub does not lead back to yet: where to
    // enter it.
    moved: known ? undefined : settings
  }
})
