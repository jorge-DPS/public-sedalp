<script setup lang="ts">
import type { ApexOptions } from "apexcharts";
import type { ChartSeries, ChartTokens } from "~/utils/chartTokens";
import type { BarGroup } from "~/utils/populationStats";

/** Columnas agrupadas desde cero, con su tabla para lectores de pantalla. El alto llega por clase en `height`. */
const props = defineProps<{ title: string; series: ChartSeries[]; groups: BarGroup[]; note: string; source: string; height: string }>();

const data = computed(() => props.series.map((item, index) => ({ name: item.label, data: props.groups.map((group) => group.bars[index]?.value ?? 0) })));
const values = computed(() => props.groups.flatMap((group) => group.bars.map((bar) => bar.value)));
/** El «%» ya está en el título: sin él, las cifras caben en el celular. */
const label = (group: number, series: number) => props.groups[group]?.bars[series]?.text.replace(/\s*%$/, "") ?? "—";

const options = (tokens: ChartTokens): ApexOptions => ({
  // Sin márgenes ni ejes propios: cada nombre, en HTML, queda centrado bajo su grupo.
  chart: { type: "bar", sparkline: { enabled: true } },
  colors: props.series.map((item) => tokens[item.token]),
  plotOptions: { bar: { columnWidth: props.series.length > 2 ? "86%" : "72%", dataLabels: { position: "top" } } },
  stroke: { show: true, width: 2, colors: [tokens.white] },
  dataLabels: {
    enabled: true, offsetY: -22, style: { fontSize: "13px", fontWeight: 600, colors: [tokens.navy] },
    formatter: (_value, { seriesIndex, dataPointIndex }) => label(dataPointIndex, seriesIndex),
  },
  xaxis: { categories: props.groups.map((group) => group.label), crosshairs: { show: false }, tooltip: { enabled: false } },
  // El tope deja sitio a la cifra de la columna más alta.
  yaxis: { show: false, min: Math.min(0, ...values.value) * 1.15, max: Math.max(0.01, ...values.value) * 1.15 },
  tooltip: { shared: true, intersect: false },
});
const tooltip = (index: number) => {
  const group = props.groups[index];
  return group && { title: group.label, lines: group.bars.map((bar, item) => `${props.series[item]?.label}: ${bar.detail}`) };
};
</script>

<template>
  <div>
    <h4 class="text-balance text-[18.5px] font-semibold leading-snug">{{ title }}</h4>
    <SitdLegend :series="series" />
    <div :class="['mt-3 border-b border-simred-slate', height]"><LazySitdApex type="bar" :series="data" :options="options" :tooltip="tooltip" :description="`Gráfico de columnas: ${title}. Los valores están en la tabla que sigue.`" /></div>
    <ul class="mt-2 grid auto-cols-fr grid-flow-col text-center text-[14px] leading-tight text-body sm:text-[15px]" aria-hidden="true"><li v-for="group in groups" :key="group.label" class="px-1">{{ group.label }}</li></ul>
    <div class="sr-only"><table>
      <caption>{{ title }}</caption>
      <thead><tr><td /><th v-for="item in series" :key="item.label" scope="col">{{ item.label }}</th></tr></thead>
      <tbody><tr v-for="group in groups" :key="group.label"><th scope="row">{{ group.label }}</th><td v-for="(bar, index) in group.bars" :key="index">{{ bar.detail }}</td></tr></tbody>
    </table></div>
    <p class="mt-4 max-w-[70ch] text-[15.5px] leading-relaxed text-body">{{ note }}</p>
    <p class="mt-1.5 text-sm text-body">{{ source }}</p>
  </div>
</template>
