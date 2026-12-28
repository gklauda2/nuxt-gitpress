import type { H3Event } from 'h3'

function hostOf(address: string): string {
  try {
    return new URL(address).host
  } catch {
    return ''
  }
}

/**
 * Refuses a writing call that comes from a foreign site. The hosts the
 * editor is opened under are the one this server answers on, and the one of
 * the blog where the administration is passed on from a path of it. Behind
 * such a rewrite the server sees its own host only; the address GitHub
 * returns to (NUXT_OAUTH_GITHUB_REDIRECT_URL) names the other.
 */
export function requireOwnOrigin(event: H3Event) {
  const redirectUrl = useRuntimeConfig(event).oauth.github.redirectURL
  const hosts = [getRequestURL(event).host, typeof redirectUrl === 'string' ? hostOf(redirectUrl) : ''].filter(Boolean)
  const origin = getRequestHeader(event, 'origin')
  if (!origin || !hosts.includes(hostOf(origin))) {
    throw createError({ statusCode: 403, statusMessage: 'Foreign origin' })
  }
}
