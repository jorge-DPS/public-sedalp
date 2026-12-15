<script setup lang="ts">
import { simredTopics } from "~/data/simredTopics";
import type { SimredSector } from "~/composables/useSimredData";
import { count, mmBs, percent, ratio } from "~/utils/simredFormat";

const props = defineProps<{
  sectors: readonly SimredSector[];
  /** Base del porcentaje de la temática; por defecto, la suma de los sectores. */
  total?: number;
  lede?: string;
}>();

const groups = computed(() => {
  const map = new Map<string, { id: string; label: string; cost: number; count: number; sectors: SimredSector[] }>();
  for (const sector of props.sectors) {
    if (!(sector.count > 0)) continue;
    const id = sector.topic ?? "otros";
    const label = simredTopics.find((topic) => topic.id === id)?.label ?? "Otros sectores";
    const group = map.get(id) ?? { id, label, cost: 0, count: 0, sectors: [] };
    group.cost += sector.cost;
    group.count += sector.count;
    group.sectors.push(sector);
    map.set(id, group);
  }
  return [...map.values()].sort((a, b) => b.cost - a.cost).map((group) => ({
    ...group, sectors: [...group.sectors].sort((a, b) => b.cost - a.cost),
  }));
});
const base = computed(() => props.total ?? groups.value.reduce((sum, group) => sum + group.cost, 0));
</script>

<template>
  <SimredSection
    title="¿En qué se invierte?"
    :lede="lede ?? 'Barra oscura: parte de la cartera total que va a cada temática. Barra cobre: cómo se reparte esa temática entre sus sectores.'"
  >
    <p v-if="!groups.length" class="mt-4 border-t border-brand-navy pt-4 text-[13px] text-body">No hay proyectos registrados en este territorio.</p>
    <table v-else class="mt-4 w-full border-t border-brand-navy text-[13px]">
      <caption class="sr-only">Inversión por temática y sector</caption>
      <thead class="sr-only">
        <tr><th scope="col">Temática o sector</th><th scope="col">Proporción</th><th scope="col">%</th><th scope="col">Monto y proyectos</th></tr>
      </thead>
      <tbody v-for="group in groups" :key="group.id">
        <tr class="border-b border-border-soft">
          <th scope="row" class="py-2.5 pr-3 text-left font-semibold text-heading">{{ group.label }}<span class="block text-[12px] font-normal tabular-nums text-[#5E636B] sm:hidden">{{ mmBs(group.cost) }} MM Bs · {{ count(group.count) }} proy.</span></th>
          <td class="w-[34%] py-2.5 pr-3"><span class="block h-2.5 bg-[#ECE9E0]"><span class="block h-full bg-brand-navy" :style="{ width: Math.max(ratio(group.cost, base) * 100, 0.6) + '%' }" /></span></td>
          <td class="w-14 py-2.5 pr-3 text-right font-semibold tabular-nums">{{ percent(group.cost, base) }} %</td>
          <td class="hidden py-2.5 text-[12.5px] tabular-nums text-[#3E444D] sm:table-cell">{{ mmBs(group.cost) }} MM Bs · {{ count(group.count) }} proy.</td>
        </tr>
        <tr v-for="sector in group.sectors" :key="sector.id" class="border-b border-border-soft">
          <th scope="row" class="py-2 pl-4 pr-3 text-left font-normal text-[#3E444D]">
            <span class="relative block pl-4 before:absolute before:left-0 before:top-[-0.6em] before:h-[1.25em] before:w-2.5 before:border-b before:border-l before:border-[#B9B6AB]">{{ sector.name }}<span class="block text-[12px] tabular-nums text-[#5E636B] sm:hidden">{{ mmBs(sector.cost) }} MM Bs · {{ count(sector.count) }} proy.</span></span>
          </th>
          <td class="py-2 pr-3"><span class="block h-1.5 bg-[#ECE9E0]"><span class="block h-full bg-brand-copper" :style="{ width: Math.max(ratio(sector.cost, group.cost) * 100, 0.6) + '%' }" /></span></td>
          <td class="py-2 pr-3 text-right tabular-nums">{{ percent(sector.cost, group.cost) }} %</td>
          <td class="hidden py-2 text-[12.5px] tabular-nums text-[#3E444D] sm:table-cell">{{ mmBs(sector.cost) }} MM Bs · {{ count(sector.count) }} proy.</td>
        </tr>
      </tbody>
    </table>
    <slot />
  </SimredSection>
</template>
