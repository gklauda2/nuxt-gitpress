import type { EditorProps } from '@nuxt/ui'
import type { Extensions } from '@tiptap/core'
import { Typography } from '@tiptap/extension-typography'
import { lineEnd } from '../tiptap-extensions/lineEnd'
import { plainHeading } from '../tiptap-extensions/heading'
import { linkedImage, mediaImage } from '../tiptap-extensions/mediaImage'
import { numericOrderedList } from '../tiptap-extensions/orderedList'
import { imageParagraph } from '../tiptap-extensions/paragraph'
import { readMore } from '../tiptap-extensions/readMore'
import { tableExtensions } from '../tiptap-extensions/table'

/** Extensions of the post editor: deliberately only what a blog post needs. */
export function useBlogEditorExtensions() {
  const media = useMediaStore()
  const { t, locale } = useNuxtApp().$i18n
  const blogText = useBlogText()

  const extensions: Extensions = [
    // Quotation marks and dash of the blog's language while typing (German:
    // „…“ and an en dash). They end up in the post, so they follow the
    // language of the blog, not that of the interface.
    Typography.configure({
      openDoubleQuote: blogText('editor.typography.openDoubleQuote'),
      closeDoubleQuote: blogText('editor.typography.closeDoubleQuote'),
      openSingleQuote: blogText('editor.typography.openSingleQuote'),
      closeSingleQuote: blogText('editor.typography.closeSingleQuote'),
      emDash: blogText('editor.typography.emDash')
    }),
    numericOrderedList,
    imageParagraph,
    plainHeading,
    lineEnd,
    ...tableExtensions,
    readMore.configure({ label: t('editor.readMore.marker'), language: locale.value }),
    // Replaces the image extension of UEditor (switched off there with `:image="false"`).
    // Inline, as Markdown has it: an image may stand inside a line of text. As
    // a block it would make such a paragraph invalid, and the editor then
    // drops the image at the next keystroke and cannot undo it.
    mediaImage.configure({ resolveUrl: media.resolveUrl }),
    linkedImage
  ]

  const starterKit: EditorProps['starterKit'] = {
    // Replaced by numericOrderedList.
    orderedList: false,
    // Replaced by plainHeading.
    heading: false,
    // Replaced by imageParagraph.
    paragraph: false
  }

  return { extensions, starterKit }
}
