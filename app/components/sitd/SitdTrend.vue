<script setup lang="ts">
import type { TrendPoint } from "~/utils/populationStats";

/** Línea de tendencia ajustada a su propio rango, con el valor sobre cada punto y el año debajo. El alto llega por clase. */
const props = defineProps<{ points: TrendPoint[]; large?: boolean }>();
const spots = computed(() => {
  const values = props.points.map((point) => point.value);
  const low = Math.min(...values);
  const range = Math.max(...values) - low;
  const last = props.points.length - 1;
  return props.points.map((point, index) => ({ ...point, x: last ? 9 + index / last * 82 : 50, y: range ? 100 - (point.value - low) / range * 100 : 50, last: index === last }));
});
</script>

<template>
  <div :class="['relative tabular-nums', large ? 'text-base sm:text-lg' : 'text-[13px]']">
    <div :class="['absolute inset-x-0', large ? 'bottom-11 top-10' : 'bottom-8 top-7']">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" class="absolute inset-0 size-full overflow-visible text-brand-navy" aria-hidden="true">
        <polyline :points="spots.map((spot) => `${spot.x},${spot.y}`).join(' ')" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
      </svg>
      <ul>
        <li v-for="spot in spots" :key="spot.year">
          <span class="absolute -translate-x-1/2 text-body" :style="{ left: spot.x + '%', top: `calc(100% + ${large ? 16 : 11}px)` }">{{ spot.year }}<span class="sr-only">: </span></span>
          <span :class="['absolute size-[9px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-navy', large ? 'size-3' : '']" :style="{ left: spot.x + '%', top: spot.y + '%' }" aria-hidden="true" />
          <span :class="['absolute -translate-x-1/2 -translate-y-full whitespace-nowrap', spot.last ? 'font-semibold text-brand-navy' : 'text-body']" :style="{ left: spot.x + '%', top: `calc(${spot.y}% - ${large ? 10 : 6}px)` }">{{ spot.label }}</span>
        </li>
      </ul>
    </div>
  </div>
</template>
