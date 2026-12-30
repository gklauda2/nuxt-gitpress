import type { InjectionKey } from 'vue'

export interface ViewedImage {
  src: string
  alt: string
  caption?: string
}

/**
 * Opens an image in full size in a layer over the page, from where one can go
 * on to the other images of the text. Provided by the
 * layout that carries the layer; where nobody provides it (the preview of
 * the editor), an image stays a plain image.
 */
export const IMAGE_VIEWER: InjectionKey<(images: ViewedImage | ViewedImage[], index?: number) => void> = Symbol('image-viewer')

/**
 * Set where images are meant to be enlarged: on a post and on a page, not in
 * a list, where a click leads to the post.
 */
export const IMAGE_ZOOM: InjectionKey<boolean> = Symbol('image-zoom')

/** Set by a link of a text: an image inside it belongs to that link. */
export const INSIDE_LINK: InjectionKey<boolean> = Symbol('inside-link')

/**
 * Whether opening an image in the layer shows noticeably more than the page:
 * `full` is the width of the file, `shown` the width the image has on the
 * page, `viewport` the width of the window, which the layer cannot exceed.
 */
export function worthIt(full: number, shown: number, viewport: number): boolean {
  return Math.min(full, viewport) >= shown * 1.25
}

/**
 * Address of the full image, given by the link the build put around an image
 * with smaller steps. The image itself may show one of the steps.
 */
export const FULL_IMAGE: InjectionKey<string> = Symbol('full-image')
