<script setup lang="ts">
// The Markdown source of a text, with colours (`utils/markdownSource.ts`).
import { EditorState } from '@codemirror/state'
import { EditorView } from '@codemirror/view'

const model = defineModel<string>({ required: true })

const props = defineProps<{
  label: string
  direction: 'ltr' | 'rtl'
  language: string
}>()

const { t } = useI18n()

const host = useTemplateRef('host')
let view: EditorView | undefined

function stateOf(text: string) {
  const say = (key: string) => t(`editor.post.text.search.${key}`)
  return EditorState.create({
    doc: text,
    extensions: [
      markdownSource,
      EditorView.contentAttributes.of({
        'aria-label': props.label,
        'dir': props.direction,
        'lang': props.language,
        // It is a text, on a phone too.
        'autocapitalize': 'sentences',
        'autocorrect': 'on'
      }),
      EditorState.phrases.of({
        'Find': say('find'),
        'Replace': say('replaceWith'),
        'next': say('next'),
        'previous': say('previous'),
        'replace': say('replace'),
        'replace all': say('replaceAll'),
        'match case': say('matchCase'),
        'close': say('close'),
        'current match': say('current'),
        'on line': say('line'),
        'replaced match on line $': say('replacedOne'),
        'replaced $ matches': say('replacedAll'),
        'Selection deleted': say('deleted')
      }),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) model.value = update.state.doc.toString()
      })
    ]
  })
}

onMounted(() => {
  view = new EditorView({ state: stateOf(model.value), parent: host.value! })
})
onBeforeUnmount(() => view?.destroy())

// A text from elsewhere starts anew: undoing must not lead back into the one
// before it. Line ends are all the same here, so they are no difference.
watch(model, (text) => {
  if (view && text.replace(/\r\n?/g, '\n') !== view.state.doc.toString()) view.setState(stateOf(text))
})
</script>

<template>
  <div ref="host" />
</template>
