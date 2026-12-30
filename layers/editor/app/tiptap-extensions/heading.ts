import { Heading } from '@tiptap/extension-heading'
import { plainColons } from './paragraph'

// Heading in which a colon before a word stays a colon, as in the paragraph.
type HeadingRenderer = NonNullable<typeof Heading.config.renderMarkdown>
const render = Heading.config.renderMarkdown as HeadingRenderer

export const plainHeading = Heading.extend({
  renderMarkdown: (function (node, helpers, context) {
    return plainColons(render.call(this, node, helpers, context))
  }) as HeadingRenderer
})
