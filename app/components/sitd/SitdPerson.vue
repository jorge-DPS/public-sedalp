<script setup lang="ts">
/** Figura de una persona, siempre junto a su texto. El color llega por clase (text-…) y el tamaño por alto (h-…). */
defineProps<{ kind: "hombre" | "mujer" | "nino" | "mayor" }>();
const MAN = "M10 20h20a6 6 0 0 1 6 6v27a3.2 3.2 0 0 1-6.4 0V31H28v60a3.7 3.7 0 0 1-7.4 0V58h-1.2v33a3.7 3.7 0 0 1-7.4 0V31h-1.6v22a3.2 3.2 0 0 1-6.4 0V26a6 6 0 0 1 6-6z";
const WOMAN = "M14 20h12a6 6 0 0 1 5.7 4.2L38.5 46a3.2 3.2 0 0 1-6.1 2L27.2 32h-.7L33 64h-4.8v27a3.7 3.7 0 0 1-7.4 0V64h-1.6v27a3.7 3.7 0 0 1-7.4 0V64H7l6.5-32h-.7L7.6 48a3.2 3.2 0 0 1-6.1-2l6.8-21.8A6 6 0 0 1 14 20z";
const CHILD = "M12 21h16a6 6 0 0 1 5 3l5 13a3 3 0 0 1-5.5 2.4L28 31v40a3.5 3.5 0 0 1-7 0V54h-2v17a3.5 3.5 0 0 1-7 0V31l-4.5 8.4A3 3 0 0 1 2 37l5-13a6 6 0 0 1 5-3z";
</script>

<template>
  <svg v-if="kind === 'nino'" viewBox="0 -2 40 78" fill="currentColor" aria-hidden="true"><circle cx="20" cy="9.5" r="10.5" /><path :d="CHILD" transform="translate(0 1)" /></svg>
  <svg v-else :viewBox="kind === 'mayor' ? '0 0 54 96' : '0 0 40 96'" fill="currentColor" aria-hidden="true">
    <circle cx="20" cy="9" r="8" />
    <path :d="kind === 'mujer' ? WOMAN : MAN" />
    <path v-if="kind === 'mayor'" d="M42 93V54a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
</template>
