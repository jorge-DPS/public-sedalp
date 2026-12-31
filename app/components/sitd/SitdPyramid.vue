<script setup lang="ts">
import type { PyramidRow } from "~/utils/populationStats";
import { share } from "~/utils/populationStats";
import { count } from "~/utils/simredFormat";

/** Pirámide de edades: edades al borde, mujeres a la izquierda y hombres a la derecha, en porcentaje de toda la población. */
const props = defineProps<{ title: string; rows: PyramidRow[]; note: string }>();
const series = [{ label: "Mujeres", tone: "bg-brand-copper" }, { label: "Hombres", tone: "bg-simred-steel" }];
const max = computed(() => Math.max(1, ...props.rows.flatMap((row) => [row.menPart, row.womenPart])) * 1.02);
/* Marcas pares a cada lado del cero. */
const ticks = computed(() => {
  const side = Array.from({ length: Math.floor(max.value / 2) }, (_, index) => (index + 1) * 2);
  return [...side.map((value) => -value).reverse(), 0, ...side].map((value) => ({ value, left: 50 + value / max.value * 50 }));
});
</script>

<template>
  <div>
    <h4 class="text-balance text-[18.5px] font-semibold leading-snug">{{ title }}</h4>
    <SitdLegend :series="series" />
    <div class="relative mt-4 pb-8">
      <div class="absolute inset-y-0 left-[4.75rem] right-0 text-[13px] tabular-nums text-body" aria-hidden="true">
        <span v-for="tick in ticks" :key="tick.value" class="absolute bottom-7 top-0 border-l border-border-soft" :style="{ left: tick.left + '%' }"><span class="absolute left-0 top-full -translate-x-1/2 whitespace-nowrap pt-1.5">{{ Math.abs(tick.value) }} %</span></span>
      </div>
      <table class="relative block">
        <caption class="sr-only">{{ title }}</caption>
        <thead class="sr-only"><tr><th scope="col">Edad</th><th scope="col">Mujeres</th><th scope="col">Hombres</th></tr></thead>
        <tbody class="block">
          <tr v-for="row in rows" :key="row.label" tabindex="0" class="group relative grid h-[18px] grid-cols-[4.75rem_minmax(0,1fr)_minmax(0,1fr)] items-center focus-visible:outline-2 focus-visible:outline-brand-copper">
            <th scope="row" class="whitespace-nowrap text-left text-[13px] font-normal leading-none tabular-nums text-body">{{ row.label }}</th>
            <td class="flex h-[15px] justify-end"><span class="bg-brand-copper group-hover:opacity-85" :style="{ width: row.womenPart / max * 100 + '%' }" /><span class="sr-only">{{ count(row.women) }}, {{ share(row.womenPart) }}</span></td>
            <td class="flex h-[15px]"><span class="bg-simred-steel group-hover:opacity-85" :style="{ width: row.menPart / max * 100 + '%' }" /><span class="sr-only">{{ count(row.men) }}, {{ share(row.menPart) }}</span></td>
            <td class="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 grid w-max -translate-x-1/2 gap-1 rounded-md bg-brand-navy px-3.5 py-2.5 text-[13px] leading-snug tabular-nums text-white opacity-0 group-hover:opacity-100 group-focus:opacity-100" aria-hidden="true">
              <b class="font-semibold">{{ row.label }} años</b>
              <span>Mujeres: {{ count(row.women) }} ({{ share(row.womenPart) }})</span>
              <span>Hombres: {{ count(row.men) }} ({{ share(row.menPart) }})</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="mt-4 max-w-[70ch] text-[15.5px] leading-relaxed text-body">{{ note }}</p>
  </div>
</template>
