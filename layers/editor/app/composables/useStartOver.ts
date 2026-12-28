/** Forgets the GitHub App that was picked for a new blog, and begins its setup anew. */
export function useStartOver() {
  const { t } = useI18n()
  const pending = ref(false)
  const problem = ref<string>()

  async function startOver() {
    pending.value = true
    try {
      await $fetch('/api/sign-in/app', { method: 'DELETE' })
      // Without the message of the last attempt in the address.
      reloadNuxtApp({ path: `${useRuntimeConfig().app.baseURL.replace(/\/+$/, '')}/login`, force: true })
    } catch {
      problem.value = t('editor.login.errors.login')
      pending.value = false
    }
  }
  return { pending, problem, startOver }
}
