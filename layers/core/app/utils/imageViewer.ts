import type { InjectionKey } from 'vue'

export interface ViewedImage {
  src: string
  alt: string
}

/**
 * Opens an image in full size in a layer over the page. Provided by the
 * layout that carries the layer; where nobody provides it (the preview of
 * the editor), an image stays a plain image.
 */
export const IMAGE_VIEWER: InjectionKey<(image: ViewedImage) => void> = Symbol('image-viewer')

/**
 * Set where images are meant to be enlarged: on a post and on a page, not in
 * a list, where a click leads to the post.
 */
export const IMAGE_ZOOM: InjectionKey<boolean> = Symbol('image-zoom')

/** Set by a link of a text: an image inside it belongs to that link. */
export const INSIDE_LINK: InjectionKey<boolean> = Symbol('inside-link')
