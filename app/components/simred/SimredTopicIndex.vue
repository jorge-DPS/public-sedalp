<script setup lang="ts">
import { simredTopics, topicStatusColor } from "~/data/simredTopics";
import type { SimredLevel, SimredSector } from "~/composables/useSimredData";
import { levelIn, type SimredLink } from "~/types/simred";
import { count, mmBs, ratio } from "~/utils/simredFormat";

const props = defineProps<{
  sectors: readonly SimredSector[];
  level: SimredLevel;
  id: number | null;
  link: SimredLink;
}>();


const rows = computed(() => {
  const list = simredTopics.filter((topic) => topic.id !== "resumen" && topic.id !== "proyectos").map((topic) => {
    const sectors = props.sectors.filter((sector) => sector.topic === topic.id);
    const cost = sectors.reduce((sum, sector) => sum + sector.cost, 0);
    const projects = sectors.reduce((sum, sector) => sum + sector.count, 0);
    let text: string | undefined;
    if (topic.id === "poblacion") text = "Sin datos aún: llegará del Censo 2024 (INE)";
    else if (topic.id === "presupuesto") text = "POA municipales publicados por cada gobierno municipal";
    else if (!projects) text = "Ningún proyecto registrado " + levelIn[props.level];
    const dot = topic.id === "presupuesto" ? topicStatusColor.parcial : projects ? topicStatusColor.parcial : topicStatusColor.pendiente;
    return { topic, cost, projects, text, dot };
  });
  return list.sort((a, b) => b.cost - a.cost);
});
const max = computed(() => Math.max(1, ...rows.value.map((row) => row.cost)));
</script>

<template>
  <SimredSection
    title="Elija una temática"
    :lede="`Resumen de cada temática ${levelIn[level]}. El punto indica si hay datos completos, parciales o todavía no. Al elegir una, se abre su pestaña.`"
  >
    <ul class="mt-4 border-t border-brand-navy">
      <li v-for="row in rows" :key="row.topic.id">
        <NuxtLink :to="link(level, id, row.topic.id)" class="grid border-b border-border-soft grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3 text-[13.5px] hover:bg-white/60 sm:grid-cols-[1.75rem_minmax(0,11rem)_minmax(0,1fr)_7rem_auto]">
          <svg class="size-6 text-[#886F38]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="row.topic.icon" /></svg>
          <span class="font-semibold text-heading">{{ row.topic.label }}</span>
          <span class="col-span-3 col-start-2 row-start-2 flex items-start gap-2 text-[13px] text-[#3E444D] sm:col-span-1 sm:col-start-3 sm:row-start-1">
            <span class="mt-[7px] size-2 shrink-0 rounded-full" :style="{ background: row.dot }" aria-hidden="true" />
            <span v-if="row.text">{{ row.text }}</span>
            <span v-else><b class="font-semibold text-heading">{{ mmBs(row.cost) }} MM Bs</b> en {{ count(row.projects) }} {{ row.projects === 1 ? "proyecto" : "proyectos" }}</span>
          </span>
          <span class="hidden h-2 bg-[#ECE9E0] sm:block"><span class="block h-full bg-brand-navy" :style="{ width: ratio(row.cost, max) * 100 + '%' }" /></span>
          <span class="col-start-3 row-start-1 text-[13px] font-medium text-[#6E5A2C] sm:col-start-5">Ver →</span>
        </NuxtLink>
      </li>
    </ul>
  </SimredSection>
</template>
