<script setup lang="ts">
import type { ApexOptions } from "apexcharts";
import type { ChartTokens } from "~/utils/chartTokens";

/** Barras horizontales de territorios; el clic elige uno, que queda en azul marino. */
const props = defineProps<{ title: string; rows: { id: number; name: string; value: number; text: string; lines: string[] }[]; max?: number; description: string }>();
const chosen = defineModel<number>();
const series = computed(() => [{ name: props.title, data: props.rows.map((row) => row.value) }]);
const options = (tokens: ChartTokens): ApexOptions => ({
  // Sin márgenes ni ejes propios: cada barra queda a la altura de su nombre, que va en HTML y no se corta.
  chart: { type: "bar", sparkline: { enabled: true } },
  colors: props.rows.map((row) => row.id === chosen.value ? tokens.navy : tokens.slate),
  plotOptions: { bar: { horizontal: true, distributed: true, barHeight: "58%", dataLabels: { position: "top" } } },
  dataLabels: {
    enabled: true, textAnchor: "start", offsetX: 8, style: { fontSize: "14px", fontWeight: 600, colors: [tokens.navy] },
    formatter: (_value, { dataPointIndex }) => props.rows[dataPointIndex]?.text ?? "—",
  },
  xaxis: { categories: props.rows.map((row) => row.name), max: (props.max ?? Math.max(1, ...props.rows.map((row) => row.value))) * 1.4, crosshairs: { show: false } },
});
const tooltip = (index: number) => {
  const row = props.rows[index];
  return row && { title: row.name, lines: row.lines };
};
</script>

<template>
  <div class="choose grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-x-4" :style="{ height: `${rows.length * 46}px` }">
    <ul class="grid auto-rows-fr text-sm leading-tight sm:text-[15px]" aria-hidden="true"><li v-for="row in rows" :key="row.id" :class="['flex items-center', row.id === chosen ? 'font-semibold' : '']">{{ row.name }}</li></ul>
    <LazySitdApex type="bar" :series="series" :options="options" :tooltip="tooltip" :description="description" @select="chosen = rows[$event]?.id" />
  </div>
</template>

<style scoped>
.choose :deep(.apexcharts-bar-area) {
  cursor: pointer;
}
</style>
