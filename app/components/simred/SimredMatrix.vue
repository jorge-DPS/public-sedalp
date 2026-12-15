<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { advanceLight, count, mmBs, type TrafficLight } from "~/utils/simredFormat";

export interface SimredMatrixItem {
  id: number;
  name: string;
  cost: number;
  advancing: number;
  total: number;
  to: RouteLocationRaw;
}

const props = defineProps<{ items: readonly SimredMatrixItem[]; empty: readonly string[]; highlightId?: number }>();

const LOW = 25_000_000;
const HIGH = 60_000_000;
const columns = [
  { id: 0, label: "Inversión baja", detail: "menos de 25 MM Bs" },
  { id: 1, label: "Inversión media", detail: "25 a 60 MM Bs" },
  { id: 2, label: "Inversión alta", detail: "más de 60 MM Bs" },
] as const;
const rows: { light: TrafficLight; label: string; detail: string; tint: string }[] = [
  { light: "green", label: "Avance alto", detail: "2 de cada 3 proyectos o más en marcha", tint: "#DEE8E0" },
  { light: "amber", label: "Avance medio", detail: "entre 40 % y 2 de cada 3", tint: "#F4EBD3" },
  { light: "red", label: "Avance bajo", detail: "menos de 40 %", tint: "#F2DFDB" },
];

function column(cost: number): number {
  return cost < LOW ? 0 : cost <= HIGH ? 1 : 2;
}

const placed = computed(() => props.items.filter((item) => item.total > 0).map((item) => ({
  ...item, column: column(item.cost), light: advanceLight(item.advancing, item.total) as TrafficLight,
})));

function cell(light: TrafficLight, col: number) {
  return placed.value.filter((item) => item.light === light && item.column === col).sort((a, b) => b.cost - a.cost);
}

const reading = computed(() => {
  const watch = placed.value.filter((item) => item.column === 2 && item.light === "red").sort((a, b) => b.cost - a.cost)[0];
  const good = placed.value.filter((item) => item.column === 2 && item.light === "green").sort((a, b) => b.cost - a.cost)[0];
  if (watch && good) {
    return `${good.name} y ${watch.name} reciben inversión alta, pero en ${watch.name} solo ${count(watch.advancing)} de ${count(watch.total)} proyectos avanzan. Es el caso a revisar con el municipio.`;
  }
  if (watch) return `${watch.name} recibe ${mmBs(watch.cost)} MM Bs, pero solo ${count(watch.advancing)} de ${count(watch.total)} proyectos avanzan. Es el caso a revisar con el municipio.`;
  const lowCount = placed.value.filter((item) => item.light === "red").length;
  if (lowCount) return `Ningún municipio con inversión alta tiene avance bajo. ${count(lowCount)} municipios con inversión menor tienen menos de 40 % de proyectos en marcha.`;
  return "Ningún municipio tiene avance bajo: en todos, al menos 40 % de los proyectos están en ejecución o concluidos.";
});
</script>

<template>
  <SimredSection title="¿Dónde avanza la inversión y dónde no?" lede="Inversión de izquierda a derecha; avance de abajo hacia arriba. Arriba a la derecha: mucha inversión que avanza.">
    <div class="mt-4 overflow-x-auto">
      <div class="grid min-w-[560px] grid-cols-[6.5rem_repeat(3,minmax(0,1fr))] gap-[3px]">
        <template v-for="row in rows" :key="row.light">
          <div class="flex flex-col items-end justify-center pr-2 text-right leading-tight">
            <span class="text-[13px] text-[#3E444D]">{{ row.label }}</span>
            <span class="text-[12px] text-[#5E636B]">{{ row.detail }}</span>
          </div>
          <div v-for="col in columns" :key="col.id" class="min-h-[76px] px-3 py-3 text-[13px] leading-relaxed" :style="{ background: row.tint }">
            <template v-if="cell(row.light, col.id).length">
              <NuxtLink
                v-for="item in cell(row.light, col.id)"
                :key="item.id"
                :to="item.to"
                :class="['block hover:underline', item.id === highlightId ? 'outline outline-2 outline-brand-navy' : '']"
              ><b class="font-semibold text-heading">{{ item.name }}</b> <span class="tabular-nums text-[#3E444D]">{{ mmBs(item.cost) }}</span></NuxtLink>
            </template>
            <span v-else class="text-[#9A9C9F]" aria-label="Ningún municipio">—</span>
          </div>
        </template>
        <span />
        <div v-for="col in columns" :key="col.id" class="pt-2 text-center text-[12.5px] leading-tight text-[#3E444D]">
          {{ col.label }}<br><span class="text-[12px] text-[#5E636B]">{{ col.detail }}</span>
        </div>
      </div>
    </div>
    <p class="mt-4 border-l-[3px] border-brand-copper pl-3 text-[13px] leading-relaxed text-[#3E444D]">Lectura: {{ reading }}</p>
    <p v-if="empty.length" class="mt-2 text-[12.5px] text-[#5E636B]">Sin proyectos registrados: {{ empty.join(", ") }}.</p>
  </SimredSection>
</template>
