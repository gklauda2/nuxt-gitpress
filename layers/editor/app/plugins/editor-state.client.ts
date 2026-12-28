// Asks the server once whether a repository is configured, before the first
// screen decides if it demands a sign-in. Without an answer the editor
// assumes there is one: asking for a sign-in too much is the safe mistake.
export default defineNuxtPlugin(async () => {
  const configured = useState('editor-configured', () => true)
  const signInMethod = useState<'web' | 'device'>('editor-sign-in', () => 'web')
  try {
    const state = await $fetch<{ configured: boolean, signIn: 'web' | 'device' }>('/api/editor')
    configured.value = state.configured
    signInMethod.value = state.signIn
  } catch {
    configured.value = true
  }
})
