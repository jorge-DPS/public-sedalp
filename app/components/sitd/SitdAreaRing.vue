<script setup lang="ts">
import type { ApexOptions } from "apexcharts";
import { AREA_SERIES, type ChartTokens } from "~/utils/chartTokens";
import { share } from "~/utils/populationStats";
import { count } from "~/utils/simredFormat";

/** Anillo con la parte urbana y rural de un territorio. */
const props = defineProps<{ name: string; urban?: number; rural?: number; source: string }>();
const areas = computed(() => props.urban === undefined || props.rural === undefined ? [] : [props.urban, props.rural].map((value, index) => {
  const total = props.urban! + props.rural!;
  return { label: AREA_SERIES[index]!.label, value, part: share(total > 0 ? value / total * 100 : 0) };
}));
const options = (tokens: ChartTokens): ApexOptions => ({
  labels: areas.value.map((area) => area.label), colors: AREA_SERIES.map((item) => tokens[item.token]),
  stroke: { width: 2, colors: [tokens.white] }, dataLabels: { enabled: false },
  plotOptions: { pie: { expandOnClick: false, donut: { size: "70%" } } },
});
const tooltip = (index: number) => {
  const area = areas.value[index];
  return area && { title: `${area.label}, ${props.name}`, lines: [`${count(area.value)} personas (${area.part})`] };
};
</script>

<template>
  <div>
    <h4 class="text-[18.5px] font-semibold leading-snug" aria-live="polite">Área urbana y rural, {{ name }}</h4>
    <template v-if="areas.length">
      <SitdLegend :series="AREA_SERIES" />
      <div class="mt-4 size-[180px]"><LazySitdApex type="donut" :series="areas.map((area) => area.value)" :options="options" :tooltip="tooltip" :description="`Anillo con la población urbana y rural de ${name}. Los valores están en la lista que sigue.`" /></div>
      <dl class="mt-4 max-w-[300px] text-[15px] tabular-nums">
        <div v-for="area in areas" :key="area.label" class="flex justify-between gap-4 border-b border-border-soft py-2"><dt class="text-body">{{ area.label }}</dt><dd><b class="font-semibold">{{ area.part }}</b> · {{ count(area.value) }}</dd></div>
      </dl>
    </template>
    <p v-else class="mt-2 text-body">— Sin datos de área urbana y rural.</p>
    <p class="mt-3 text-sm text-body">{{ source }}</p>
  </div>
</template>
