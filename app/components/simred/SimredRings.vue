<script setup lang="ts">
export interface SimredRing {
  key: string;
  /** 0 a 1. */
  value: number;
  /** Texto del centro, sin «%». */
  display: string;
  color: "green" | "red" | "navy" | "copper";
  word: string;
  detail: string;
}

defineProps<{ rings: readonly SimredRing[] }>();
const colors = { green: "#3F7D58", red: "#B4473D", navy: "#1D2532", copper: "#A78A48" } as const;
const radius = 42;
const circumference = 2 * Math.PI * radius;
</script>

<template>
  <ul class="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
    <li v-for="ring in rings" :key="ring.key" class="flex flex-col items-center text-center">
      <svg viewBox="0 0 100 100" class="size-[104px] sm:size-[112px]" aria-hidden="true">
        <circle cx="50" cy="50" :r="radius" fill="none" stroke="#E6E3D8" stroke-width="8" />
        <circle
          v-if="ring.value > 0"
          cx="50" cy="50" :r="radius" fill="none" :stroke="colors[ring.color]" stroke-width="8"
          :stroke-dasharray="`${Math.max(ring.value * circumference, 1.5)} ${circumference}`"
          transform="rotate(-90 50 50)"
        />
        <text x="50" y="50" text-anchor="middle" dominant-baseline="central" class="fill-heading font-semibold" style="font-size: 22px; font-variant-numeric: tabular-nums">
          {{ ring.display }}<tspan style="font-size: 11px" dx="1">%</tspan>
        </text>
      </svg>
      <p class="mt-3 text-[14px] font-semibold text-heading">{{ ring.word }}</p>
      <p class="mt-1 max-w-[15rem] text-[12.5px] leading-snug text-[#525862]">{{ ring.detail }}</p>
    </li>
  </ul>
</template>
