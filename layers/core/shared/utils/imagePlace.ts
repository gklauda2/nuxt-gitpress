import { isAudioAddress } from './media'

// Where an image stands in its text, how wide it is and what is written below
// it, on the site, in the preview and in the editor alike:
// `![photo](/uploads/photo.avif){width=300 align=left caption="Photo: Ann"}`.

export const IMAGE_ALIGNS = ['left', 'center', 'right'] as const
export type ImageAlign = typeof IMAGE_ALIGNS[number]

/** Width of an image the text flows around, where none is named. */
export const FLOATING_WIDTH = 300

// Less than this beside an image, and the text goes below it.
const LEAST_TEXT = '13rem'

/**
 * Margin between an image of the given width and the text beside it. Where
 * hardly any room is left there, as on a phone, the margin takes that room:
 * then no text stands beside the image in a strip of single words.
 */
export function floatMargin(width: number): string {
  const left = `(100% - ${width}px)`
  return `max(1.5rem, min(${left}, (${LEAST_TEXT} - ${left}) * 9999))`
}

export interface ImagePlace {
  width?: number
  align?: ImageAlign
}

/** Reads the attributes of an image; what is no width or no direction is left out. */
export function imagePlace(attributes: Record<string, unknown>): ImagePlace {
  const width = Math.round(Number(attributes.width)) || 0
  const align = IMAGE_ALIGNS.find(name => name === attributes.align)
  return { ...(width > 0 ? { width } : {}), ...(align ? { align } : {}) }
}

/** What is written below an image; empty if nothing is. */
export function imageCaption(attributes: Record<string, unknown>): string {
  return typeof attributes.caption === 'string' ? attributes.caption.replace(/\s+/g, ' ').trim() : ''
}

// Around an image with a caption. An image stands inside a paragraph, where
// HTML allows no `figure`: these are `span` elements that say what they are.
export const FIGURE_CLASS = 'image-figure'
export const CAPTION_CLASS = 'image-caption'

export interface ImageFigure {
  caption: string
  style: string
}

export const figureProps = ({ style }: ImageFigure) => ({ class: FIGURE_CLASS, role: 'figure', ...(style ? { style } : {}) })

/** The width an image is shown with at most, in pixels; nothing if it may fill the text. */
export function widthLimit({ width, align }: ImagePlace): number | undefined {
  return width ?? (align === 'left' || align === 'right' ? FLOATING_WIDTH : undefined)
}

/** The style of an image, empty for one that names nothing. `fileWidth`: a smaller image is not blown up. */
export function imageStyle(place: ImagePlace, fileWidth?: number): string {
  const limit = widthLimit(place)
  const rules = limit ? [`max-width: min(100%, ${limit}px)`] : []
  if (place.align === 'center') {
    rules.push('display: block', 'margin-inline: auto')
  } else if (place.align) {
    const beside = floatMargin(Math.min(limit!, fileWidth || limit!))
    rules.push(`float: ${place.align}`, place.align === 'left' ? `margin: 0.35rem ${beside} 0.75rem 0` : `margin: 0.35rem 0 0.75rem ${beside}`)
  }
  return rules.join('; ')
}

/**
 * Makes the style of an image out of what its text says about it. What is not
 * understood stays on the image, as does a style of its own. With a caption the
 * style belongs to the figure around both, which the caller has to add.
 */
export function placeImage(props: Record<string, unknown>, fileWidth?: number): ImagePlace & { figure?: ImageFigure } {
  const place = imagePlace(props)
  const caption = imageCaption(props)
  delete props.caption
  const style = imageStyle(place, fileWidth)
  // A player has no width of its own that the figure could take.
  const figure = caption ? { caption, style: isAudioAddress(String(props.src ?? '')) ? 'width: 100%' : style } : undefined
  if (style && !figure) props.style = typeof props.style === 'string' && props.style.trim() ? `${props.style.trim().replace(/;$/, '')}; ${style}` : style
  if (place.align) delete props.align
  // With a height beside it, the browser keeps the room free.
  if (place.width && !props.height) delete props.width
  return figure ? { ...place, figure } : place
}
