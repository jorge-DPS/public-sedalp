<script setup lang="ts">
/** Ícono en negativo: el dibujo calado sobre un círculo macizo. El tamaño y los colores llegan por clase. */
defineProps<{ path: string }>();
</script>

<template>
  <span class="grid shrink-0 place-items-center rounded-full transition-colors duration-150" aria-hidden="true">
    <svg viewBox="0 0 24 24" class="size-[54%]" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path :d="path" /></svg>
  </span>
</template>
