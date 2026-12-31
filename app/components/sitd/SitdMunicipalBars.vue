<script setup lang="ts">
import type { ApexOptions } from "apexcharts";
import type { ChartTokens } from "~/utils/chartTokens";
import { AREA_SERIES } from "~/utils/chartTokens";
import { municipalName, share, type MatrixCell, type MunicipalYear } from "~/utils/populationStats";
import { count } from "~/utils/simredFormat";

/** Parte urbana y rural de cada municipio, en barras que suman 100 %. Los nombres van en HTML para que no se corten. */
const props = defineProps<{ rows: MunicipalYear[]; year: number; /** Municipio destacado. */ current?: number }>();
const areas = [{ name: "Urbana", read: (row: MunicipalYear) => row.urban }, { name: "Rural", read: (row: MunicipalYear) => row.rural }];
const series = computed(() => areas.map(({ name, read }) => ({ name, data: props.rows.map((row) => read(row).share ?? 0) })));
const options = (tokens: ChartTokens): ApexOptions => ({
  chart: { type: "bar", stacked: true, sparkline: { enabled: true } },
  colors: AREA_SERIES.map((item) => tokens[item.token]),
  plotOptions: { bar: { horizontal: true, barHeight: "68%" } },
  stroke: { show: true, width: 2, colors: [tokens.white] },
  // En una franja muy angosta la cifra no cabe: queda en el tooltip.
  dataLabels: { enabled: true, style: { fontSize: "13px", fontWeight: 600, colors: [tokens.white, tokens.navy] }, dropShadow: { enabled: false }, formatter: (value, { w }) => Number(value) / 100 * w.globals.gridWidth >= 46 ? share(Number(value)) : "" },
  xaxis: { categories: props.rows.map((row) => row.name), max: 100, crosshairs: { show: false } },
});
const first = computed(() => props.rows[0]?.matrix[0]?.cells[0]?.year === props.year);
const text = (name: string, cell: MatrixCell) => `${name}: ${count(cell.count)} (${share(cell.share ?? 0)}), tasa ${cell.rate === undefined ? first.value ? "sin dato" : "no se calcula" : share(cell.rate)}`;
const tooltip = (index: number) => {
  const row = props.rows[index];
  return row && { title: `${municipalName(row.name)}, ${props.year}`, lines: areas.map(({ name, read }) => text(name, read(row))) };
};
</script>

<template>
  <div>
    <SitdLegend :series="AREA_SERIES.map((item, index) => ({ ...item, label: areas[index]!.name }))" />
    <div class="mt-4 grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[9rem_minmax(0,1fr)]" :style="{ height: `${Math.max(rows.length * 46, 138)}px` }">
      <ul class="grid auto-rows-fr text-sm leading-tight sm:text-[15px]" aria-hidden="true"><li v-for="row in rows" :key="row.id" class="flex items-center"><span :class="row.id === current ? 'border-l-4 border-brand-copper pl-2 font-semibold' : ''">{{ municipalName(row.name) }}</span></li></ul>
      <LazySitdApex type="bar" :series="series" :options="options" :tooltip="tooltip" :description="`Barras con la parte urbana y rural por municipio, ${year}. Los valores están en la lista que sigue.`" />
    </div>
    <ul class="sr-only"><li v-for="row in rows" :key="row.id">{{ municipalName(row.name) }}. {{ areas.map(({ name, read }) => text(name, read(row))).join(". ") }}.</li></ul>
  </div>
</template>
