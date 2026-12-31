<script setup lang="ts">
import type { ApexOptions } from "apexcharts";
import type { ChartTokens } from "~/utils/chartTokens";
import { GROWTH_SERIES } from "~/utils/chartTokens";
import { axisFrom, freeLabels, growthLines, inUnits, pointLines } from "~/utils/populationStats";
import type { MatrixRow } from "~/utils/populationStats";
import { count } from "~/utils/simredFormat";

/** Población total, urbana y rural de un territorio en una misma escala desde cero. Cada punto muestra su tasa, cantidad y porcentaje. */
const props = defineProps<{ title: string; rows: MatrixRow[] }>();
const lines = computed(() => growthLines(props.rows));
const years = computed(() => lines.value[0]?.cells.map((cell) => cell.year) ?? []);
const series = computed(() => lines.value.map(({ label, cells }) => ({ name: label, data: cells.map((cell) => cell.count) })));
const axis = computed(() => axisFrom(Math.max(...series.value.flatMap((item) => item.data))));
/** Por censo y serie: si su cifra cabe sin tapar otra. */
const labelled = computed(() => years.value.map((_year, index) => freeLabels(series.value.map((item) => item.data[index]!), axis.value.max)));
const options = (tokens: ChartTokens): ApexOptions => ({
  colors: GROWTH_SERIES.map((item) => tokens[item.token]),
  stroke: { width: 3.5, curve: "straight" },
  markers: { size: 7, strokeWidth: 2, strokeColors: tokens.white, hover: { size: 10 } },
  grid: { borderColor: `${tokens.slate}44`, padding: { top: 0, right: 42, bottom: 0, left: 48 } },
  dataLabels: {
    enabled: true, offsetY: -11, background: { enabled: false }, style: { fontSize: "13px", fontWeight: 600, colors: [tokens.navy] },
    formatter: (value, { seriesIndex, dataPointIndex }) => labelled.value[dataPointIndex]?.[seriesIndex] ? count(Number(value)) : "",
  },
  xaxis: { categories: years.value.map(String), labels: { style: { fontSize: "15px" } }, axisTicks: { show: false }, axisBorder: { color: tokens.slate }, crosshairs: { show: false }, tooltip: { enabled: false } },
  yaxis: { min: 0, max: axis.value.max, tickAmount: axis.value.ticks, labels: { style: { fontSize: "13px" }, formatter: inUnits } },
  // Con los mismos años en las tres líneas, ApexCharts solo distingue la serie si el cursor está sobre el punto.
  tooltip: { shared: false, intersect: true },
});
const tooltip = (index: number, line: number) => {
  const row = lines.value[line];
  return row?.cells[index] && { title: `${row.label}, ${row.cells[index].year}`, lines: pointLines(row.cells, index) };
};
</script>

<template>
  <div>
    <SitdLegend :series="GROWTH_SERIES" />
    <div class="mt-3 h-[400px]"><LazySitdApex type="line" :series="series" :options="options" :tooltip="tooltip" :description="`Gráfico de líneas: ${title}. Los valores están en la tabla que sigue.`" /></div>
    <div class="sr-only"><table>
      <caption>{{ title }}</caption>
      <thead><tr><td /><th v-for="year in years" :key="year" scope="col">{{ year }}</th></tr></thead>
      <tbody><tr v-for="row in lines" :key="row.label"><th scope="row">{{ row.label }}</th><td v-for="(cell, index) in row.cells" :key="cell.year">{{ pointLines(row.cells, index).join(". ") }}</td></tr></tbody>
    </table></div>
  </div>
</template>
