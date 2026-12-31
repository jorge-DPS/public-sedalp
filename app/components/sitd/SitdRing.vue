<script setup lang="ts">
import { percent } from "~/utils/simredFormat";

/** Anillo de una parte del total. El color del trazo llega por clase (text-…). */
defineProps<{ part: number; total: number }>();
</script>

<template>
  <span class="relative grid size-28 shrink-0 place-items-center sm:size-32">
    <svg viewBox="0 0 100 100" class="absolute inset-0 -rotate-90" fill="none" stroke-width="10" aria-hidden="true">
      <circle cx="50" cy="50" r="44" class="stroke-[#e4e0d2]" />
      <circle cx="50" cy="50" r="44" stroke="currentColor" pathLength="100" :stroke-dasharray="`${total > 0 ? part / total * 100 : 0} 100`" />
    </svg>
    <b class="relative text-2xl font-semibold tabular-nums text-brand-navy sm:text-[28px]">{{ percent(part, total) }} %</b>
  </span>
</template>
