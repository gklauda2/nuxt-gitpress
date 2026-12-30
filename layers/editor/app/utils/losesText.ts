import type { ParsedNode } from '../../shared/utils/textLoss'

/**
 * Whether a text says less after the visual editor has written it
 * (`shared/utils/textLoss.ts`). Read with the parser of the site, which is only
 * loaded here. A text that cannot be read or written is no text to be changed
 * blindly either.
 */
export async function losesText(before: string, write: () => string, shown: () => string): Promise<boolean> {
  if (!before.trim()) return false
  try {
    const after = write()
    const { parseMarkdown } = await import('@nuxtjs/mdc/runtime')
    // The empty line: a text that begins with a rule is not to be read as the head of a file.
    const [old, now] = (await Promise.all([before, after].map(text => parseMarkdown(`\n${text}`, { highlight: false })))).map(({ body }) => body as unknown as ParsedNode)
    return showsMore(old!, shown()) || Boolean(textLoss(old!, now!))
  } catch {
    return true
  }
}
