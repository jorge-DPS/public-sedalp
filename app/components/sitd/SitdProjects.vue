<script setup lang="ts">
import type { Population } from "~/composables/usePopulation";
import type { SitdScope } from "~/composables/useSitdData";
import type { Territory } from "~/types/observatory";
import { INVESTMENT_LIMITS, POPULATION_LIMITS, bandOf, isMoving, progressHeadline, regionProjects, statusGroups } from "~/utils/departmentStats";
import { count, mmBsShort, percent, regionShortName } from "~/utils/simredFormat";

const props = defineProps<{ scope?: SitdScope | null; status: string; regions: readonly Territory[]; municipalities: number; population?: Population | null; populationStatus: string }>();
defineEmits<{ retry: []; retryPopulation: [] }>();

/** Sectores que en la página se leen como «caminos, puentes y transporte». */
const ROADS = ["Infraestructura vial", "Puentes", "Equipamiento urbano y transporte"];
const INSTITUTIONS: Record<string, { name: string; short: string }> = {
  ABC: { name: "la Administradora Boliviana de Carreteras (ABC)", short: "la ABC" },
  GADLP: { name: "la Gobernación", short: "la Gobernación" },
};

const projects = computed(() => props.scope?.projects ?? []);
const moving = computed(() => projects.value.filter(isMoving).length);
const title = computed(() => projects.value.length ? progressHeadline(moving.value, projects.value.length) : "Proyectos en el departamento");

/* Los tres primeros son un mismo recorrido; los detenidos van aparte. */
const ORDER = ["por-empezar", "marcha", "terminados", "detenidos", "sin-estado"];
const statuses = computed(() => statusGroups(projects.value).sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key))
  .map((item) => ({ ...item, tone: item.key === "marcha" || item.key === "terminados" ? "text-brand-copper" : item.key === "por-empezar" ? "text-simred-slate" : "text-brand-gray" })));

const roads = computed(() => projects.value.reduce((sum, project) => ROADS.includes(project.sector) ? sum + project.cost : sum, 0));
const places = computed(() => new Set(projects.value.flatMap((project) => project.municipalityIds)).size);
const institutions = computed(() => (props.scope?.institutions ?? []).map((item) => ({ ...item, ...(INSTITUTIONS[item.code] ?? { name: item.name, short: item.name }) })));
const listed = computed(() => new Intl.ListFormat("es", { type: "conjunction" }).format(institutions.value.map((item) => `${count(item.count)} de ${item.name}`)));
const lead = computed(() => {
  const total = props.scope?.cost ?? 0;
  const top = institutions.value[0];
  return [
    { value: `${percent(roads.value, total)} %`, label: "de la inversión es para caminos, puentes y transporte" },
    ...(top ? [{ value: `${percent(top.cost, total)} %`, label: `de la inversión la pone ${top.short}` }] : []),
  ];
});

const byRegion = computed(() => regionProjects(projects.value, props.regions.map((item) => item.id))
  .map((row) => ({ ...row, name: regionShortName(props.regions.find((item) => item.id === row.id)?.name ?? "") })));
const progress = computed(() => byRegion.value.filter((row) => row.total)
  .map(({ id, name, total, moving: own }) => ({ id, name, value: own / total * 100, label: `${percent(own, total)} %`, detail: `(${count(own)} de ${count(total)})` }))
  .sort((a, b) => b.value - a.value));

/* Matriz: regiones numeradas por inversión. */
const matrix = computed(() => byRegion.value.flatMap((row) => {
  const people = props.population?.regions.find((item) => item.id === row.id)?.population;
  return people === undefined ? [] : [{ ...row, people, x: bandOf(people, POPULATION_LIMITS), y: bandOf(row.cost, INVESTMENT_LIMITS) }];
}).sort((a, b) => b.cost - a.cost).map((row, index) => ({ ...row, number: index + 1 })));
const mostPeople = computed(() => [...matrix.value].sort((a, b) => b.people - a.people)[0]?.id);
const mostCost = computed(() => matrix.value[0]?.id);
const tone = (id: number) => id === mostPeople.value || id === mostCost.value ? "bg-brand-copper-dark" : "bg-brand-navy";
const bands = (limits: readonly [number, number], text: (value: number) => string, unit = "") =>
  [`Menos de ${unit}${text(limits[0])}`, `${unit}${text(limits[0])} a ${text(limits[1])}`, `Más de ${unit}${text(limits[1])}`];
const columns = bands(POPULATION_LIMITS, count);
const rows = bands(INVESTMENT_LIMITS, mmBsShort, "Bs ").map((label, y) => ({ label: label + " M", y })).reverse();
</script>

<template>
  <div class="grid gap-14">
    <h2 class="max-w-[30ch] text-balance text-[30px] font-semibold leading-[1.15] sm:text-[42px]">{{ title }}</h2>
    <SitdState :ready="Boolean(scope)" :status="status" what="la información de proyectos" @retry="$emit('retry')">
      <p v-if="!projects.length">Todavía no hay proyectos publicados en el departamento.</p>
      <template v-else>
        <ul class="grid grid-cols-2 gap-x-5 gap-y-8 xl:grid-cols-4">
          <li v-for="(item, index) in statuses" :key="item.key" class="relative">
            <SitdRing :part="item.count" :total="projects.length" :class="item.tone" />
            <span v-if="index < 2" class="absolute left-[8.75rem] right-[-0.5rem] top-16 border-t-2 border-[#cfccc0] max-xl:hidden" aria-hidden="true" />
            <b class="mt-4 block text-lg font-semibold leading-snug">{{ item.label }}</b>
            <span class="tabular-nums text-body">{{ count(item.count) }} {{ item.count === 1 ? "proyecto" : "proyectos" }}</span>
          </li>
        </ul>

        <SitdLead :title="roads > scope!.cost / 2 ? 'La mayor inversión va a caminos' : 'En qué se invierte'" :figures="lead">
          <p>Son {{ count(scope!.count) }} proyectos por Bs {{ mmBsShort(scope!.cost) }} millones, en {{ count(places) }} de los {{ count(municipalities) }} municipios.</p>
          <p class="mt-3">De ellos, {{ listed }}.</p>
        </SitdLead>

        <section>
          <h3 class="text-balance text-2xl font-semibold leading-snug sm:text-[28px]">Dónde avanzan más los proyectos</h3>
          <p class="mb-6 mt-2 text-body">Parte de los proyectos de cada región que ya está en marcha o terminó.</p>
          <SitdRegionBars :rows="progress" :reference="moving / projects.length * 100" :reference-label="`Todo el departamento: ${percent(moving, projects.length)} %`" :max="100" />
        </section>

        <section>
          <h3 class="max-w-[36ch] text-balance text-2xl font-semibold leading-snug sm:text-[28px]">{{ !matrix.length ? "Población e inversión por región" : mostPeople === mostCost ? "La región con más gente es también la que recibe más inversión" : "La región con más gente no es la que recibe más inversión" }}</h3>
          <div class="mt-6">
            <SitdState :ready="Boolean(population)" :status="populationStatus" what="la población de las regiones" @retry="$emit('retryPopulation')">
              <div class="grid gap-8 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] xl:gap-12">
                <div aria-hidden="true">
                  <p class="mb-3 text-sm font-semibold">Inversión</p>
                  <div class="grid grid-cols-[4.75rem_repeat(3,minmax(0,1fr))] gap-1.5 text-[13px] leading-snug text-body sm:grid-cols-[9.5rem_repeat(3,minmax(0,1fr))]">
                    <template v-for="row in rows" :key="row.y">
                      <span class="self-center pr-1">{{ row.label }}</span>
                      <span v-for="x in 3" :key="x" class="flex min-h-24 flex-wrap content-center items-center justify-center gap-2 bg-brand-cream p-2">
                        <span v-for="region in matrix.filter((item) => item.x === x - 1 && item.y === row.y)" :key="region.id" :class="['grid size-10 place-items-center rounded-full text-base font-semibold text-white', tone(region.id)]">{{ region.number }}</span>
                      </span>
                    </template>
                    <span />
                    <span v-for="label in columns" :key="label" class="pt-1 text-center">{{ label }}</span>
                  </div>
                  <p class="mt-3 text-right text-sm font-semibold">Habitantes</p>
                </div>
                <ol>
                  <li v-for="region in matrix" :key="region.id" class="flex items-center gap-4 border-b border-border-soft py-2.5">
                    <span :class="['grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold text-white', tone(region.id)]">{{ region.number }}</span>
                    <span class="min-w-0">
                      <b class="block font-semibold leading-snug">{{ region.name }}</b>
                      <span class="text-sm tabular-nums text-body">Bs {{ mmBsShort(region.cost) }} millones · {{ count(region.people) }} habitantes</span>
                    </span>
                  </li>
                </ol>
              </div>
            </SitdState>
          </div>
          <p class="mt-5 max-w-[60ch] text-sm leading-relaxed text-body">Un proyecto que cruza varias regiones cuenta en cada una, por eso los montos de las regiones no se suman entre sí.</p>
        </section>
      </template>
    </SitdState>
  </div>
</template>
