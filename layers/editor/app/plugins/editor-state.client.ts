// Asks the server once whether a repository is configured, before the first
// screen decides if it demands a sign-in. Without an answer the editor
// assumes there is one: asking for a sign-in too much is the safe mistake.
export default defineNuxtPlugin(async () => {
  const configured = useState('editor-configured', () => true)
  try {
    configured.value = (await $fetch<{ configured: boolean }>('/api/editor')).configured
  } catch {
    configured.value = true
  }
})
