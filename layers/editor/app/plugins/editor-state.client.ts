// Asks the server once whether a repository is configured, before the first
// screen decides if it demands a sign-in. Without an answer the editor
// assumes there is one: asking for a sign-in too much is the safe mistake.
export default defineNuxtPlugin(async () => {
  const configured = useState('editor-configured', () => true)
  const signInMethod = useState<'web' | 'device'>('editor-sign-in', () => 'web')
  const incomplete = useState('editor-incomplete', () => false)
  try {
    const state = await $fetch<{ configured: boolean, incomplete: boolean, signIn: 'web' | 'device' }>('/api/editor')
    configured.value = state.configured
    incomplete.value = state.incomplete
    signInMethod.value = state.signIn
  } catch {
    configured.value = true
  }
})
