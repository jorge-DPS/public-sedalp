<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import type { SitdScope } from "~/composables/useSitdData";
import { isMoving, statusGroups, statusLabel } from "~/utils/departmentStats";
import type { TerritoryFacts } from "~/utils/territoryStats";
import { count, mmBsShort } from "~/utils/simredFormat";

/** Proyectos registrados en una región, provincia o municipio. */
const props = defineProps<{ facts: TerritoryFacts; scope?: SitdScope | null; status: string; to: (id: number) => RouteLocationRaw }>();
defineEmits<{ retry: [] }>();

const TOP = 5;
const projects = computed(() => props.scope?.projects ?? []);
const noun = (value: number) => value === 1 ? "proyecto" : "proyectos";
const money = (value: number) => `Bs ${mmBsShort(value)} millones`;
const total = (list: readonly { cost: number }[]) => list.reduce((sum, item) => sum + item.cost, 0);

/* Los tres primeros son un mismo recorrido; los detenidos van aparte. */
const ORDER = ["por-empezar", "marcha", "terminados", "detenidos", "sin-estado"];
const statuses = computed(() => statusGroups(projects.value).sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key))
  .map((item) => ({ ...item, tone: item.key === "marcha" || item.key === "terminados" ? "text-brand-copper" : item.key === "por-empezar" ? "text-simred-slate" : "text-brand-gray" })));

const sectors = computed(() => {
  const rows = [...new Set(projects.value.map((item) => item.sector))].map((sector) => {
    const own = projects.value.filter((item) => item.sector === sector);
    return { name: sector || "Sin sector informado", count: own.length, cost: total(own) };
  }).sort((a, b) => b.cost - a.cost);
  return rows.map((row) => ({ ...row, width: rows[0]!.cost > 0 ? `${row.cost / rows[0]!.cost * 100}%` : "0" }));
});

const open = ref(false);
const list = useId();
const shown = computed(() => open.value ? projects.value : projects.value.slice(0, TOP));

/** Los municipios propios; en la página de un municipio no hace falta. */
const municipalities = computed(() => props.facts.province ? [] : props.facts.municipalities.map((item) => {
  const own = projects.value.filter((project) => project.municipalityIds.includes(item.id));
  return { ...item, count: own.length, moving: own.filter(isMoving).length, cost: total(own) };
}).sort((a, b) => b.cost - a.cost));
</script>

<template>
  <div class="@container max-w-[1016px]">
    <SitdState :ready="Boolean(scope)" :status="status" what="la información de proyectos" @retry="$emit('retry')">
      <p v-if="!scope?.count" class="text-lg text-body">Todavía no hay proyectos registrados en {{ facts.name }}.</p>
      <template v-else>
        <ul class="flex flex-wrap gap-x-12 gap-y-7 text-lg leading-snug text-body">
          <li v-for="item in [{ value: count(scope.count), text: noun(scope.count) }, { value: mmBsShort(scope.cost), text: 'millones de bolivianos en proyectos registrados' }]" :key="item.text"><b class="mb-3 block text-[clamp(3.25rem,16vw,6.25rem)] font-semibold leading-none tracking-[-0.05em] tabular-nums text-brand-navy lg:max-xl:text-[4.5rem]">{{ item.value }}</b>&#32;<span class="block max-w-[17rem]">{{ item.text }}</span></li>
        </ul>

        <SitdBlock title="Estado de los proyectos">
          <ul class="mt-7 grid grid-cols-2 gap-x-5 gap-y-8 @[37rem]:grid-cols-4">
            <li v-for="item in statuses" :key="item.key">
              <SitdRing :part="item.count" :total="projects.length" :class="item.tone" />
              <b class="mt-4 block text-[17px] font-semibold leading-snug">{{ item.label }}</b>
              <span class="mt-1 block tabular-nums text-body">{{ count(item.count) }} {{ noun(item.count) }}</span>
              <span class="block text-[15px] tabular-nums text-body">{{ money(item.cost) }}</span>
            </li>
          </ul>
        </SitdBlock>

        <SitdBlock title="Proyectos por sector">
          <ol class="mt-6 grid gap-5">
            <li v-for="row in sectors" :key="row.name">
              <p class="flex flex-wrap items-baseline justify-between gap-x-6"><b class="font-semibold">{{ row.name }}</b><span class="tabular-nums text-body">{{ count(row.count) }} {{ noun(row.count) }}, {{ money(row.cost) }}</span></p>
              <span class="mt-2 block h-3 bg-brand-cream" aria-hidden="true"><span class="block h-full min-w-0.5 bg-brand-copper" :style="{ width: row.width }" /></span>
            </li>
          </ol>
        </SitdBlock>

        <SitdBlock title="Los de mayor inversión">
          <ol :id="list" class="mt-5">
            <li v-for="project in shown" :key="project.id" class="grid gap-x-8 gap-y-1 border-b border-border-soft py-4 @[35rem]:grid-cols-[minmax(0,1fr)_auto]">
              <b class="font-semibold leading-snug">{{ project.name }}</b>
              <b class="whitespace-nowrap font-semibold tabular-nums @[35rem]:text-right">{{ money(project.cost) }}</b>
              <span class="text-[15px] text-body">{{ [project.sector, project.institution].filter(Boolean).join(", ") }}</span>
              <span class="text-[15px] text-body @[35rem]:text-right">{{ statusLabel(project.statusCode) }}</span>
            </li>
          </ol>
          <button v-if="projects.length > TOP" type="button" class="mt-6 min-h-11 rounded-button border border-brand-navy px-5 text-[15px] font-semibold hover:bg-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-copper" :aria-expanded="open" :aria-controls="list" @click="open = !open">{{ open ? `Ver solo los ${TOP} primeros` : `Ver los ${count(projects.length)} proyectos` }}</button>
        </SitdBlock>

        <SitdBlock v-if="municipalities.length > 1" title="Proyectos por municipio" lead="Un proyecto puede abarcar más de un municipio; por eso las filas no se suman entre sí.">
          <table class="mt-5 w-full text-left tabular-nums">
            <thead><tr class="border-b-2 border-brand-navy align-bottom text-[14px] leading-tight @[35rem]:text-[15px]"><th scope="col" class="pb-2 pr-2 font-semibold">Municipio</th><th scope="col" class="px-2 pb-2 text-right font-semibold">Proyectos</th><th scope="col" class="px-2 pb-2 text-right font-semibold">En marcha o terminados</th><th scope="col" class="pb-2 pl-2 text-right font-semibold">Millones de Bs</th></tr></thead>
            <tbody>
              <tr v-for="row in municipalities" :key="row.id" class="border-b border-border-soft">
                <th scope="row" class="pr-2 font-medium"><NuxtLink :to="to(row.id)" class="flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-brand-copper">{{ row.name }}</NuxtLink></th>
                <td class="px-2 text-right">{{ count(row.count) }}</td><td class="px-2 text-right">{{ count(row.moving) }}</td><td class="pl-2 text-right font-semibold">{{ row.cost ? mmBsShort(row.cost) : "0" }}</td>
              </tr>
            </tbody>
          </table>
        </SitdBlock>
        <p class="mt-14 border-t border-border-soft pt-5 text-sm leading-relaxed text-body">Fuentes: Gobernación, POA 2027; ABC, Agenda de proyectos, mayo 2026.</p>
      </template>
    </SitdState>
  </div>
</template>
