import { parseDocument } from 'yaml'

/**
 * YAML as Nuxt Content reads it: a file with a slip in it (a key written
 * twice, a tab) still says the rest. The build must not fail over a file the
 * pages can do with, nor read something else from it.
 */
export function readYaml(text: string): Record<string, unknown> | undefined {
  try {
    const data: unknown = parseDocument(text.replace(/^\uFEFF/, '')).toJSON() ?? {}
    return data && typeof data === 'object' && !Array.isArray(data) ? data as Record<string, unknown> : undefined
  }
  catch {
    return undefined
  }
}
