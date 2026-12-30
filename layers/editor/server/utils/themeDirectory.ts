import type { H3Event } from 'h3'

// The directory of WordPress and the fonts of Google, asked by this server on
// behalf of whoever sits at the screen: their browser contacts neither. What
// is asked for is put together here from checked parts; no address comes from
// the browser.

const DIRECTORY = 'https://api.wordpress.org/themes/info/1.2/'
const TIMEOUT_MS = 10_000

/** Open to whoever may use the editor. */
export async function requireEditor(event: H3Event) {
  if (!openToEveryone(event)) await requireUserSession(event)
}

/** Asks another server; nothing for a missing page, an error of ours if it does not answer. */
export async function askOutside(address: string, headers: Record<string, string> = {}): Promise<Response | undefined> {
  let response: Response
  try {
    response = await fetch(address, { headers: { 'User-Agent': 'nuxt-gitpress', ...headers }, signal: AbortSignal.timeout(TIMEOUT_MS) })
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'No answer' })
  }
  if (response.ok) return response
  await response.body?.cancel()
  if (response.status === 404 || response.status === 400) return undefined
  throw createError({ statusCode: 502, statusMessage: 'No answer' })
}

const TEXT_LIMIT = 2 * 1024 * 1024

/** The text of an answer, up to a size no theme needs. */
export async function textOf(response: Response | undefined): Promise<string> {
  if (!response?.body) return ''
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let text = ''
  while (text.length < TEXT_LIMIT) {
    const { done, value } = await reader.read()
    if (done) return text + decoder.decode()
    text += decoder.decode(value, { stream: true })
  }
  await reader.cancel()
  return text.slice(0, TEXT_LIMIT)
}

export async function askDirectory(action: 'query_themes' | 'theme_information', request: Record<string, string>): Promise<Record<string, unknown>> {
  const query = new URLSearchParams({ action })
  for (const [key, value] of Object.entries(request)) query.set(`request[${key}]`, value)
  const response = await askOutside(`${DIRECTORY}?${query}`)
  if (!response) return {}
  try {
    return JSON.parse(await textOf(response)) as Record<string, unknown>
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'No answer' })
  }
}
