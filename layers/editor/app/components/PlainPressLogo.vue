<script setup lang="ts">
// The mark of the software: the letter P twice, drawn like the lines of a
// repository; the stem of the second ends in a commit. Decoration only; whoever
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
      <!-- Each a stem and its bowl. -->
      <path d="M9 23V10h1.8a3.6 3.6 0 0 1 0 7.2H9" />
      <path d="M19.2 23V10H21a3.6 3.6 0 0 1 0 7.2h-1.8" />
    </g>
    <circle
      class="fill-white dark:fill-neutral-950"
      cx="19.2"
      cy="23"
      r="2.1"
    />
  </svg>
</template>
