// Whether a text says the same after the visual editor has read and written it.
//
// The editor knows only the kinds of content a blog post needs. Whatever else a
// file holds (HTML, a component, a footnote) has no place in its document and is
// gone as soon as the text is changed there. The texts are therefore compared
// the way the site shows them: both versions, read by the parser of the site.
// Differences in the notation (`*` or `_`, the width of a table column) do not
// count, missing words, links, images and formatting do.

/** A node of a parsed text, as `parseMarkdown` of @nuxtjs/mdc returns it. */
export interface ParsedNode {
  type: string
  tag?: string
  value?: string
  props?: Record<string, unknown>
  children?: ParsedNode[]
}

// Paragraphs come and go with the tightness of a list; what they hold is compared.
const UNREMARKABLE = new Set(['p'])

function contentOf(root: ParsedNode) {
  // The letters below each kind of element, without the spaces between them:
  // one bold passage and two that touch each other are the same.
  const text = new Map<string, string>()
  // Addresses, descriptions, the first number of a list.
  const props = new Set<string>()
  // What has no text of its own: images, line breaks, rules, empty cells.
  const empty = new Map<string, number>()

  function walk(node: ParsedNode, open: string[], link = '') {
    if (node.type === 'comment') {
      props.add(`comment ${node.value?.trim()}`)
      return
    }
    if (node.type === 'text') {
      const letters = (node.value ?? '').replace(/\s+/g, '')
      for (const tag of new Set(open)) text.set(tag, (text.get(tag) ?? '') + letters)
      return
    }
    const tag = node.tag
    const inside = tag && !UNREMARKABLE.has(tag) ? [...open, tag] : open
    if (tag && !UNREMARKABLE.has(tag)) {
      for (const [name, value] of Object.entries(node.props ?? {})) {
        // The anchor of a heading is made from its text.
        if (name === 'id' && /^h[1-6]$/.test(tag)) continue
        if (value === undefined || value === null || value === '') continue
        const said = typeof value === 'string' ? value : JSON.stringify(value)
        // The site drops bare brackets in the description of an image. The editor
        // writes them so that they are shown.
        props.add(`${tag} ${name}=${name === 'alt' ? said.replace(/[[\]]/g, '') : said}`)
      }
      if (!node.children?.length) {
        // An image also counts with the link around it.
        const name = tag === 'img' ? `img ${node.props?.src} ${link}` : tag
        empty.set(name, (empty.get(name) ?? 0) + 1)
      }
    }
    const around = tag === 'a' ? String(node.props?.href) : link
    for (const child of node.children ?? []) walk(child, inside, around)
  }

  walk(root, ['text'])
  return { text, props, empty }
}

/** The first thing that is missing or different after the round trip; nothing if all is there. */
export function textLoss(before: ParsedNode, after: ParsedNode): string | undefined {
  const old = contentOf(before)
  const now = contentOf(after)
  for (const tag of new Set([...old.text.keys(), ...now.text.keys()])) {
    if ((old.text.get(tag) ?? '') !== (now.text.get(tag) ?? '')) return tag
  }
  for (const prop of old.props) if (!now.props.has(prop)) return prop
  for (const [tag, count] of old.empty) if ((now.empty.get(tag) ?? 0) < count) return `${count} × ${tag}`
}

const EMOJI = String.raw`[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200D\uFE0F]+`

/**
 * Whether the editor shows letters the site does not: the colons and names of a
 * component, attributes in braces. It would write them back as they are, but
 * takes them for words, and typing among them breaks what they stand for.
 */
export function showsMore(site: ParsedNode, shown: string): boolean {
  const letters = contentOf(site).text.get('text') ?? ''
  if (letters === shown.replace(/\s+/g, '')) return false
  // The site makes a picture of `:smile:`, the editor writes it back as it is.
  const parts = shown.split(/(:[a-z\d_+-]+:)/i).map((part, at) => {
    const plain = part.replace(/\s+/g, '').replace(/[$()*+.?[\\\]^{|}]/g, '\\$&')
    return at % 2 ? `(?:${EMOJI}|${plain})` : plain
  })
  return !new RegExp(`^${parts.join('')}$`, 'u').test(letters)
}
