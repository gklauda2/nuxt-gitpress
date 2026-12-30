import { Extension } from '@tiptap/core'
import Image from '@tiptap/extension-image'
import { Plugin } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { CAPTION_CLASS, FIGURE_CLASS, imageCaption, imagePlace, imageStyle, type ImagePlace } from '../../../core/shared/utils/imagePlace'

export interface MediaImageOptions {
  /** Whether the image stands inside a line of text (the option of the standard extension). */
  inline: boolean
  /** Replacement address for an image that does not load under its address. */
  resolveUrl: (url: string) => Promise<string | undefined>
}

// `![alt](image "title"){width=300 align=left}` and
// `[![alt](image "title")](address "title")`. What is written in another way
// (an address in angle brackets or with brackets of its own, say) is left to
// the check in `textLoss.ts`.
const TITLE = String.raw`(?:[ \t]+"((?:[^"\\]|\\.)*)")?`
const ADDRESS = String.raw`((?:[^\s()<>]|\([^\s()<>]*\))+)`
const IMAGE = String.raw`!\[((?:[^\[\]\\]|\\.|\[(?:[^\[\]\\]|\\.)*\])*)\]\(${ADDRESS}${TITLE}\)`
// Everything in the braces belongs to the image, also what the editor has no
// button for: a class, a width in per cent.
const PLACE = String.raw`\{([^{}\n]*)\}`
const LINKED_IMAGE = new RegExp(String.raw`^\[${IMAGE}(?:${PLACE})?\]\(${ADDRESS}${TITLE}\)`)
const PLACED_IMAGE = new RegExp(`^${IMAGE}(?:${PLACE})?`)

const KNOWN = /(?<=^|\s)(?:width=(["']?)\d+\1|align=(["']?)(?:left|center|right)\2)(?=\s|$)/g

const CAPTION = /(?<=^|\s)caption=(?:"([^"]*)"|'([^']*)'|([^\s"']+))(?=\s|$)/

// Inside the quotes and the braces these would end them, or the table cell.
const written = (caption: string) => caption.replace(/[&"{}|]/g, letter => ({ '&': '&amp;', '"': '&quot;' })[letter] ?? `&#${letter.charCodeAt(0)};`)
const NAMED: Record<string, string> = { amp: '&', quot: '"', apos: '\'', lt: '<', gt: '>' }
const read = (caption: string) => caption.replace(/&(?:#(\d{1,6})|(amp|quot|apos|lt|gt));/g, (_, code?: string, name?: string) => name ? NAMED[name]! : String.fromCodePoint(Number(code)))

/** What stands in the braces: `width=300 align=left`, a caption and, word for word, the rest. */
function placeFrom(braces = ''): ImagePlace & { caption: string | null, others: string | null } {
  const [found, double, single, bare] = CAPTION.exec(braces) ?? []
  const caption = read(double ?? single ?? bare ?? '') || null
  const text = found ? braces.replace(CAPTION, '') : braces
  const known = [...text.matchAll(KNOWN)].map(([entry]) => entry.replace(/["']/g, '').split('='))
  const place = imagePlace(Object.fromEntries(known))
  const others = text.replace(KNOWN, (entry) => (entry.startsWith('width') && !place.width ? entry : '')).trim().replace(/\s+/g, ' ')
  return { ...place, caption, others: others || null }
}

const unescaped = (text?: string) => text?.replace(/\\([!-/:-@[-`{-~])/g, '$1') ?? null

interface LinkedImage {
  image: { alt: string | null, src: string, title: string | null, caption: string | null, others: string | null } & ImagePlace
  link?: { href: string, title: string | null }
}

// Image in the post text. The schema is that of the standard
// extension; the rendering is custom: if an image does not load (freshly
// uploaded, site not rebuilt yet), it fetches it from the repository.
//
// That only works in a custom rendering with `ignoreMutation`: if the `src` of
// an ordinary editor image is changed from outside, the editor takes that for
// an input and redraws the image with the old address.
export const mediaImage = Image.extend<MediaImageOptions>({
  addOptions() {
    return {
      ...this.parent?.(),
      inline: true,
      resolveUrl: async () => undefined
    } as ReturnType<NonNullable<typeof this.parent>> & MediaImageOptions
  },

  // Where the image stands and its largest width in pixels. An image that is
  // pasted from a page does not bring those it has there.
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: element => Number(element.getAttribute('data-max-width')) || null,
        renderHTML: ({ width }) => width ? { 'data-max-width': width } : {}
      },
      align: {
        default: null,
        parseHTML: element => imagePlace({ align: element.getAttribute('data-align') }).align ?? null,
        renderHTML: ({ align }) => align ? { 'data-align': align } : {}
      },
      caption: {
        default: null,
        parseHTML: element => element.getAttribute('data-caption'),
        renderHTML: ({ caption }) => caption ? { 'data-caption': caption } : {}
      },
      // What else the braces behind the image say, as it stands in the file.
      others: {
        default: null,
        parseHTML: element => element.getAttribute('data-others'),
        renderHTML: ({ others }) => others ? { 'data-others': others } : {}
      }
    }
  },

  // The counterpart of `linkedImage` below.
  renderMarkdown(node, helpers, context) {
    const alt = String(node.attrs?.alt ?? '').replace(/[[\]]|\\(?=[!-/:-@[-`{-~]|$)/g, '\\$&')
    const plain = Image.config.renderMarkdown!.call(this as never, { ...node, attrs: { ...node.attrs, alt } }, helpers, context)
    const known = Object.entries(imagePlace(node.attrs ?? {})).map(([name, value]) => `${name}=${value}`)
    const caption = imageCaption(node.attrs ?? {})
    if (caption) known.push(`caption="${written(caption)}"`)
    // Of two entries with one name the site takes the last.
    let others = String(node.attrs?.others ?? '')
    for (const name of [...Object.keys(imagePlace(node.attrs ?? {})), ...(caption ? ['caption'] : [])]) others = others.replace(new RegExp(`(^|\\s)${name}=(?:"[^"]*"|'[^']*'|\\S+)`, 'g'), '')
    const place = [...known, others.trim()].filter(Boolean).join(' ')
    const image = place ? `${plain}{${place}}` : plain
    const link = (node.marks ?? []).find(mark => mark.type === 'link')?.attrs
    if (!link?.href) return image
    const title = String(link.title ?? '').replace(/["\\]/g, '\\$&')
    return title ? `[${image}](${link.href} "${title}")` : `[${image}](${link.href})`
  },

  // Marks a paragraph with nothing but images the text flows around: on the
  // site it takes no line of its own (editor.css).
  addProseMirrorPlugins() {
    return [...(this.parent?.() ?? []), new Plugin({
      props: {
        decorations({ doc }) {
          const found: Decoration[] = []
          doc.descendants((node, position) => {
            if (!node.isTextblock) return true
            let floating = node.type.name === 'paragraph'
            let images = 0
            node.forEach((child) => {
              if (child.type.name === 'image') images++
              floating &&= child.isText ? !child.text?.trim() : ['left', 'right'].includes(child.attrs.align)
            })
            if (floating && images) found.push(Decoration.node(position, position + node.nodeSize, { class: 'only-floating' }))
            return false
          })
          return DecorationSet.create(doc, found)
        }
      }
    })]
  },

  addNodeView() {
    return ({ node }) => {
      // An address that ends in an audio format is a player on the site
      // (ContentMedia.vue); the editor shows the same.
      if (typeof node.attrs.src === 'string' && isAudioAddress(node.attrs.src)) {
        const audio = document.createElement('audio')
        audio.controls = true
        audio.preload = 'none'
        audio.src = node.attrs.src
        audio.className = 'block w-full'
        if (typeof node.attrs.alt === 'string') audio.setAttribute('aria-label', node.attrs.alt)
        return { dom: audio, ignoreMutation: () => true }
      }

      const img = document.createElement('img')
      // The fallback for the rest of the document is to skip this image.
      img.dataset.mediaFallback = 'own'

      // With a caption the image stands in a figure, as on the site.
      let dom: HTMLElement = img
      const below = imageCaption(node.attrs) ? document.createElement('span') : undefined
      if (below) {
        below.className = CAPTION_CLASS
        dom = document.createElement('span')
        dom.className = FIGURE_CLASS
        dom.append(img, below)
      }

      let shown = ''
      let tried = ''

      const apply = (attrs: Record<string, unknown>) => {
        if (below) below.textContent = imageCaption(attrs)
        img.alt = typeof attrs.alt === 'string' ? attrs.alt : ''
        if (typeof attrs.title === 'string' && attrs.title) img.title = attrs.title
        else img.removeAttribute('title')
        dom.style.cssText = imageStyle(imagePlace(attrs))

        const src = typeof attrs.src === 'string' ? attrs.src : ''
        if (src !== shown) {
          shown = src
          img.src = src
        }
      }

      img.addEventListener('error', () => {
        const src = shown
        if (!src || tried === src) return
        tried = src
        this.options.resolveUrl(src).then((replacement) => {
          if (replacement && shown === src) img.src = replacement
        }).catch(() => {})
      })

      apply(node.attrs)

      return {
        dom,
        update: (updated) => {
          // An audio file in place of the image is drawn anew, as a player.
          // So is an image that gets its first caption or loses it.
          if (updated.type !== node.type || isAudioAddress(String(updated.attrs.src ?? '')) || !below !== !imageCaption(updated.attrs)) return false
          apply(updated.attrs)
          return true
        },
        ignoreMutation: () => true
      }
    }
  }
})

// An image with its place and width, and an image inside a link,
// `[![alt](image)](address)`: the link is a mark on the image, as on text. Out
// of the box the reader puts marks on text only, so the image would stay and
// its link would be gone. An extension of its own, because each can read only
// one kind of Markdown.
export const linkedImage = Extension.create({
  name: 'linkedImage',

  markdownTokenizer: {
    name: 'linkedImage',
    level: 'inline',
    start: src => src.search(/\[?!\[/),
    tokenize(src) {
      const match = LINKED_IMAGE.exec(src) ?? PLACED_IMAGE.exec(src)
      if (!match) return undefined
      const [raw, alt, imageSrc, imageTitle, place, href, linkTitle] = match
      return {
        type: 'linkedImage',
        raw,
        image: { alt: unescaped(alt), src: imageSrc, title: unescaped(imageTitle), ...placeFrom(place) },
        link: href ? { href, title: unescaped(linkTitle) } : undefined
      }
    }
  },

  parseMarkdown(token, helpers) {
    const { image, link } = token as unknown as LinkedImage
    const node = helpers.createNode('image', image)
    return link ? { ...node, marks: [{ type: 'link', attrs: link }] } : node
  }
})
