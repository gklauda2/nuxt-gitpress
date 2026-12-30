import { permalinks } from '#build/permalinks.mjs'

// The short link of WordPress, `/?p=123`, is the home page with a question
// behind it, which a static site cannot answer. The browser goes on to the
// page of the number (`modules/short-addresses.ts`).
export default defineNuxtPlugin(() => {
  if (import.meta.dev || !hasShortAddresses(permalinks.post)) return
  const id = new URLSearchParams(location.search).get('p')
  if (!id || !/^\d+$/.test(id)) return
  // The home page, also of another language: `/en/?p=123`.
  const baseURL = useRuntimeConfig().app.baseURL.replace(/\/*$/, '/')
  const language = location.pathname.slice(baseURL.length).replace(/\/$/, '')
  const languages = (useNuxtApp().$i18n as unknown as { localeCodes: { value: string[] } }).localeCodes.value
  if (!language) location.replace(`${baseURL}${id}/`)
  else if (languages.includes(language)) location.replace(`${baseURL}${language}/${id}/`)
})
