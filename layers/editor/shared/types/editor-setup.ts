/** What the sign-in page knows about a blog that is being set up. */
export interface EditorSetup {
  // The kind of GitHub App picked in this browser, if any.
  chosen?: 'own' | 'shared'
  // Whether there is a shared one to pick.
  shared: boolean
  // Where the App made just now is given access to the repository.
  install?: string
  // The blog has a new address GitHub does not lead back to: where to enter it.
  moved?: string
}
