// Asks the server once whether a repository is configured, before the first
// screen decides if it demands a sign-in. Without an answer the editor
// assumes there is one: asking for a sign-in too much is the safe mistake.
export default defineNuxtPlugin(async () => {
  // Before a screen looks for unsaved work.
  try {
    adoptFormerDrafts(localStorage)
  } catch {
    // A browser that keeps nothing.
  }

  const configured = useState('editor-configured', () => true)
  const signInMethod = useState<'web' | 'device' | 'setup'>('editor-sign-in', () => 'web')
  const incomplete = useState('editor-incomplete', () => false)
  const setup = useState<EditorSetup>('editor-setup', () => ({ shared: false }))
  try {
    const state = await $fetch<{ configured: boolean, incomplete: boolean, signIn: 'web' | 'device' | 'setup' } & EditorSetup>('/api/editor')
    configured.value = state.configured
    incomplete.value = state.incomplete
    signInMethod.value = state.signIn
    setup.value = { chosen: state.chosen, shared: state.shared, install: state.install, moved: state.moved }
  } catch {
    configured.value = true
  }
})
