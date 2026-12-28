import type { H3Event } from 'h3'

/**
 * The GitHub repository of the blog as `owner/name`, from
 * NUXT_EDITOR_REPOSITORY. It is known to the server only.
 *
 * NUXT_PUBLIC_EDITOR_REPOSITORY is where it used to be set, in the part of
 * the configuration every browser receives. The server still reads that
 * variable, so that an instance set up earlier keeps working; it reaches no
 * browser any more.
 */
export function editorRepository(event?: H3Event): string {
  const config = useRuntimeConfig(event)
  // A demo saves nowhere, even where a repository is named.
  if (config.editor.demoBuild) return ''
  return String(config.editor.repository || process.env.NUXT_PUBLIC_EDITOR_REPOSITORY || '').trim()
}

/**
 * Whether anyone may look without signing in: a demo, and an instance without
 * a repository, which runs on one's own machine. Not so an administration that
 * shares the address of the blog: if it knows no repository, it is closed.
 */
export function openToEveryone(event?: H3Event): boolean {
  const { demoBuild, closedWithoutRepository } = useRuntimeConfig(event).editor
  return Boolean(demoBuild) || (!editorRepository(event) && !closedWithoutRepository)
}
