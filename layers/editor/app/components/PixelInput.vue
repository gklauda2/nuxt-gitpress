<script setup lang="ts">
// A number of pixels, or nothing. Unlike `UInputNumber` it gives its value away
// while one types, so that saving with the keyboard finds it, and an arrow key
// in the empty field starts at a usual width instead of 0.
const props = withDefaults(defineProps<{
  /** Where an arrow key in the empty field starts. */
  start?: number
}>(), { start: 300 })

const value = defineModel<number | undefined>()

const typed = computed({
  get: () => value.value === undefined ? '' : String(value.value),
  set: (entered: string) => {
    // The field of Nuxt UI hands over a number, an emptied one an empty text.
    const number = String(entered) === '' ? Number.NaN : Math.round(Number(entered))
    value.value = number >= 0 ? number : undefined
  }
})

function onArrow(event: KeyboardEvent) {
  if (value.value !== undefined) return
  event.preventDefault()
  value.value = props.start
}

// What is no width does not stay in the field.
function onBlur(event: FocusEvent) {
  (event.target as HTMLInputElement).value = typed.value
}

// Scrolling the page is not to change the number under the pointer.
function onWheel(event: WheelEvent) {
  if (event.target === document.activeElement) (event.target as HTMLElement).blur()
}
</script>

<template>
  <UInput
    v-model="typed"
    type="number"
    min="0"
    step="1"
    dir="ltr"
    :ui="{ base: '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none' }"
    @keydown.up="onArrow"
    @keydown.down="onArrow"
    @wheel="onWheel"
    @blur="onBlur"
  />
</template>
