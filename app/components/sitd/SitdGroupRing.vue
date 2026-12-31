<script setup lang="ts">
import type { ApexOptions } from "apexcharts";
import type { ChartSeries, ChartTokens } from "~/utils/chartTokens";
import { share, type MatrixRow } from "~/utils/populationStats";
import { count } from "~/utils/simredFormat";

/** Anillo con los grupos del último censo; en el centro, la parte del primero. */
const props = defineProps<{ title: string; rows: MatrixRow[]; series: ChartSeries[] }>();
const groups = computed(() => props.series.flatMap((item, index) => {
  const cell = props.rows[index]?.cells.at(-1);
  return cell ? [{ ...item, label: props.rows[index]!.label, count: cell.count, part: share(cell.share ?? 0), rate: cell.rate === undefined ? "no se calcula" : share(cell.rate) }] : [];
}));
const options = (tokens: ChartTokens): ApexOptions => ({
  labels: groups.value.map((group) => group.label), colors: groups.value.map((group) => tokens[group.token]),
  stroke: { width: 3, colors: [tokens.white] }, dataLabels: { enabled: false },
  plotOptions: { pie: { expandOnClick: false, donut: { size: "68%" } } },
});
const tooltip = (index: number) => {
  const group = groups.value[index];
  return group && { title: group.label, lines: [`Cantidad: ${count(group.count)}`, `Porcentaje: ${group.part}`, `Tasa anual: ${group.rate}`] };
};
</script>

<template>
  <div>
    <h3 class="text-xl font-semibold leading-tight sm:text-[22px]">{{ title }}</h3>
    <div class="mt-6 flex flex-wrap items-center gap-x-8 gap-y-6">
      <div class="relative size-[200px] shrink-0 @[35rem]:size-[240px]">
        <LazySitdApex type="donut" :series="groups.map((group) => group.count)" :options="options" :tooltip="tooltip" :description="`Anillo: ${title}. Los valores están en la lista que sigue.`" />
        <p v-if="groups[0]" class="pointer-events-none absolute inset-0 grid place-content-center text-center" aria-hidden="true"><b class="text-[28px] font-semibold leading-none tabular-nums @[35rem]:text-[32px]">{{ groups[0].part }}</b><span class="mt-1.5 text-sm text-body">{{ groups[0].label.toLowerCase() }}</span></p>
      </div>
      <dl class="grid gap-5 tabular-nums">
        <div v-for="group in groups" :key="group.label">
          <dt class="flex items-center gap-2.5 text-base"><span :class="['size-3', group.tone]" aria-hidden="true" />{{ group.label }}</dt>
          <dd class="mt-0.5 text-[22px] font-semibold leading-tight">{{ count(group.count) }}</dd>
          <dd class="mt-0.5 text-[15px] text-body">{{ group.part }}, tasa {{ group.rate }}</dd>
        </div>
      </dl>
    </div>
  </div>
</template>
