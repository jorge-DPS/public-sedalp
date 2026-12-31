<script setup lang="ts">
import type { Emblem } from "~/utils/emblems";

/** La silueta de un territorio en un círculo; señalado, con los colores invertidos. El tamaño lo da quien lo usa. */
defineProps<{ emblem?: Emblem; marked?: boolean }>();
</script>

<template>
  <span :class="['block shrink-0 rounded-full transition-colors duration-150', marked ? 'bg-simred-sand text-brand-navy' : 'bg-brand-navy text-simred-sand']" aria-hidden="true">
    <svg v-if="emblem" :viewBox="emblem.viewBox" class="block size-full" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"><path :d="emblem.path" /></svg>
  </span>
</template>
