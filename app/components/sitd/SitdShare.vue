<script setup lang="ts">
import type { ShareText } from "~/utils/populationStats";

/** Anillo pequeño con la parte de la población y su explicación. */
defineProps<{ item: ShareText }>();
</script>

<template>
  <div class="flex items-center gap-4">
    <span class="relative grid size-[104px] shrink-0 place-items-center">
      <svg viewBox="0 0 140 140" class="absolute inset-0 -rotate-90 text-brand-navy" fill="none" stroke-width="17" aria-hidden="true">
        <circle cx="70" cy="70" r="61" stroke="#e8eaee" />
        <circle cx="70" cy="70" r="61" stroke="currentColor" pathLength="100" :stroke-dasharray="`${item.part} 100`" />
      </svg>
      <b class="relative text-[22px] font-semibold tabular-nums">{{ Math.round(item.part) }} %</b>
    </span>
    <p class="text-[14.5px] leading-snug text-body"><b class="mb-1 block text-base font-semibold leading-snug text-brand-navy">{{ item.title }}</b>&#32;{{ item.text }}</p>
  </div>
</template>
