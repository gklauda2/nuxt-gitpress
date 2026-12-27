<script setup lang="ts">
// The mark of the software: the letters G and P, drawn like the lines of a
// repository; the stem of the P ends in a commit. Decoration only; whoever
// shows it names it.
</script>

<template>
  <svg
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <rect
      width="32"
      height="32"
      rx="7"
      class="fill-primary"
    />
    <g
      class="stroke-white dark:stroke-neutral-950"
      stroke-width="2.6"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <!-- G: an open ring whose bar turns inwards. -->
      <path d="M16.2 12.3A6 6 0 1 0 17.5 16h-4.6" />
      <!-- P: a stem and its bowl. -->
      <path d="M21.2 23V10h1.8a3.6 3.6 0 0 1 0 7.2h-1.8" />
    </g>
    <circle
      class="fill-white dark:fill-neutral-950"
      cx="21.2"
      cy="23"
      r="2.1"
    />
  </svg>
</template>
