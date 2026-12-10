<script setup lang="ts">
import {
  calculateDemonstrationIndicator,
  demonstrationMunicipality,
  sampleYear,
  sampleYears,
  summarizeDemonstrationPopulation,
  thematicIndicators,
  type DemonstrationTopic,
} from "~/data/simred/demonstration";
import type { Territory, TerritoryContext } from "~/types/observatory";

const props = defineProps<{
  topic: DemonstrationTopic;
  scope: TerritoryContext;
  municipalities: readonly Pick<Territory, "id" | "name">[];
  enabled: boolean;
  areaKm2?: number | null;
}>();

const emit = defineEmits<{ select: [id: number] }>();
const number = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 1 });
const demoLabel = "Datos de demostración — no oficiales";
const sections = [
  { id: "resumen", label: "¿Cuántas personas viven aquí?" },
  { id: "distribucion", label: "¿Dónde vive más gente?" },
  { id: "ninez", label: "Niñez y juventud" },
  { id: "mayores", label: "Adultos mayores" },
  { id: "edades", label: "Edad y sexo" },
  { id: "evolucion", label: "Evolución de la población" },
  { id: "migracion", label: "Migración" },
  { id: "vivienda", label: "Hogares y vivienda" },
  { id: "residencia", label: "Distribución urbana y rural" },
] as const;
const activeSection = ref<typeof sections[number]["id"]>("resumen");
const showFullRanking = ref(false);
const visibleRankingLimit = 8;

const peopleIcon = "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-4m-3-9a4 4 0 0 1 0 8M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z";
const personIcon = "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z";
const houseIcon = "m3 10 9-7 9 7m-2-1v12H5V9m5 12v-7h4v7";
const densityIcon = "M4 4h16v16H4zM9 4v16m6-16v16M4 9h16M4 15h16";
const municipalityIds = computed(() => [...new Set(props.municipalities.map(({ id }) => id))]);
const population = computed(() => props.enabled && props.topic === "poblacion"
  ? summarizeDemonstrationPopulation(municipalityIds.value)
  : null);
const density = computed(() => {
  const area = props.areaKm2;
  return population.value && typeof area === "number" && Number.isFinite(area) && area > 0
    ? population.value.population / area
    : null;
});

function share(part: number, total: number): number {
  return 100 * part / total;
}

function roundedShare(part: number, total: number): number {
  return Math.round(10 * share(part, total)) / 10;
}

const overview = computed(() => {
  const values = population.value;
  if (!values) return [];
  return [
    { label: "Habitantes", value: values.population, icon: peopleIcon },
    { label: "Hombres", value: values.men, icon: personIcon },
    { label: "Mujeres", value: values.women, icon: personIcon },
    { label: "Hogares", value: values.households, icon: peopleIcon },
    { label: "Viviendas", value: values.dwellings, icon: houseIcon },
    { label: "Densidad", value: density.value, unit: "hab./km²", icon: densityIcon },
  ];
});
const residences = computed(() => {
  const values = population.value;
  if (!values) return [];
  const urbanShare = roundedShare(values.urban, values.population);
  return [
    { label: "Urbana", value: values.urban, percent: urbanShare, color: "bg-brand-navy" },
    { label: "Rural", value: values.rural, percent: 100 - urbanShare, color: "bg-brand-copper-dark" },
  ];
});
const urbanResidentsPerHundred = computed(() => {
  const values = population.value;
  return values ? Math.round(share(values.urban, values.population)) : null;
});
const municipalityComparison = computed(() => {
  if (!population.value || props.scope.level === "municipality") return [];
  const names = new Map(props.municipalities.map(({ id, name }) => [id, name]));
  return municipalityIds.value.map((id) => ({
    id,
    name: names.get(id)!,
    count: demonstrationMunicipality(id).population,
  })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es-BO"));
});
const rankedMunicipalities = computed(() => showFullRanking.value
  ? municipalityComparison.value
  : municipalityComparison.value.slice(0, visibleRankingLimit));
const ageRows = computed(() => (population.value?.ages ?? []).map((entry) => ({
  ...entry,
  total: entry.men + entry.women,
})));
const featuredAgeGroup = computed(() => {
  const youth = activeSection.value === "ninez";
  if (!youth && activeSection.value !== "mayores") return null;
  const groups = youth ? ageRows.value.slice(0, 2) : ageRows.value.slice(-2);
  return {
    title: youth ? "Niñez y juventud" : "Adultos mayores",
    label: youth ? "tienen menos de 30 años" : "tienen 60 años o más",
    groups,
    total: groups.reduce((total, group) => total + group.total, 0),
  };
});
const largestAgeGroup = computed(() => ageRows.value.reduce<(typeof ageRows.value)[number] | undefined>((largest, row) =>
  !largest || row.total > largest.total ? row : largest, undefined));
const pyramidMaximum = computed(() => Math.max(1, ...ageRows.value.flatMap(({ men, women }) => [men, women])));
const trendMaximum = computed(() => {
  const highest = Math.max(1, ...(population.value?.history ?? []).map((entry) => entry.population));
  const rounding = 10 ** Math.floor(Math.log10(highest));
  return Math.ceil(highest / rounding) * rounding;
});
const trendTicks = computed(() => [0, 0.5, 1].map((fraction) => ({
  value: trendMaximum.value * fraction,
  y: 112 - fraction * 90,
})));
const trendPoints = computed(() => (population.value?.history ?? []).map(({ year, population: value }) => ({
  year,
  x: 68 + (year - sampleYears[0]) / (sampleYear - sampleYears[0]) * 306,
  y: 112 - value / trendMaximum.value * 90,
})));
const growth = computed(() => {
  const first = population.value?.history[0];
  const last = population.value?.history.at(-1);
  return first && last ? share(last.population - first.population, first.population) : null;
});
const thematicReport = computed(() => {
  if (!props.enabled || props.topic === "poblacion" || !municipalityIds.value.length) return null;
  const report = thematicIndicators[props.topic];
  const dataset = municipalityIds.value.map(demonstrationMunicipality);
  return {
    description: report.description,
    interpretation: report.interpret(dataset, (value) => number.format(value)),
    rows: report.indicators.map((entry) => ({
      label: entry.label,
      unit: entry.unit,
      value: calculateDemonstrationIndicator(entry, dataset),
    })),
  };
});
</script>

<template>
  <div class="@container min-w-0">
    <section v-if="!enabled" class="border-t border-border-soft py-5" aria-labelledby="indicadores-en-preparacion">
      <h2 id="indicadores-en-preparacion" class="text-lg font-semibold">Información en preparación</h2>
      <p class="mt-2 text-sm text-body">Todavía no hay indicadores oficiales publicados para este tema.</p>
    </section>

    <template v-else>
      <p class="border-l-4 border-brand-copper-dark bg-brand-cream px-3 py-2.5 text-sm font-semibold text-heading">{{ demoLabel }}</p>

      <template v-if="topic === 'poblacion' && population">
        <label class="mt-3 block text-sm font-medium text-heading @md:hidden">
          Consulta de población
          <select v-model="activeSection" class="mt-1 block min-h-11 w-full rounded-none border border-brand-navy/30 bg-white px-2">
            <option v-for="item in sections" :key="item.id" :value="item.id">{{ item.label }}</option>
          </select>
        </label>
        <nav aria-label="Secciones de población" class="mt-3 hidden border-y border-border-soft @md:block">
          <ul class="flex flex-wrap gap-x-1">
            <li v-for="item in sections" :key="item.id">
              <button
                type="button"
                class="min-h-10 border-b-2 px-2 text-left text-[0.8125rem] focus-visible:-outline-offset-2"
                :class="activeSection === item.id ? 'border-brand-copper-dark font-semibold text-brand-navy' : 'border-transparent text-body hover:text-heading'"
                :aria-pressed="activeSection === item.id"
                @click="activeSection = item.id"
              >{{ item.label }}</button>
            </li>
          </ul>
        </nav>

        <section v-if="activeSection === 'resumen'" class="py-5" aria-labelledby="resumen-poblacion">
          <h2 id="resumen-poblacion" class="text-xl font-semibold">¿Cuántas personas viven aquí?</h2>
          <p class="mt-1 text-xs text-body">Escenario sintético, {{ sampleYear }}.</p>
          <dl class="mt-4 grid grid-cols-2 gap-x-3 gap-y-1 border-y border-border-soft py-2 sm:grid-cols-3">
            <div v-for="metric in overview" :key="metric.label" class="py-2">
              <dt class="flex items-center gap-2 text-sm text-body">
                <svg aria-hidden="true" viewBox="0 0 24 24" class="size-4 shrink-0 text-brand-copper-dark" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path :d="metric.icon" /></svg>
                {{ metric.label }}
              </dt>
              <dd class="mt-1 text-lg font-semibold text-heading tabular-nums">
                {{ metric.value === null ? "No disponible" : number.format(metric.value) }}
                <span v-if="metric.value !== null && metric.unit" class="text-xs font-normal">{{ metric.unit }}</span>
              </dd>
            </div>
          </dl>

          <figure class="mt-5" aria-labelledby="sexo-resumen">
            <h3 id="sexo-resumen" class="text-base font-semibold">Distribución por sexo</h3>
            <figcaption class="mt-1 text-xs text-body">{{ demoLabel }} · {{ sampleYear }}.</figcaption>
            <div class="mt-3 flex h-3 gap-px overflow-hidden" aria-hidden="true">
              <span class="bg-brand-navy" :style="{ width: share(population.men, population.population) + '%' }" />
              <span class="bg-brand-copper-dark" :style="{ width: share(population.women, population.population) + '%' }" />
            </div>
            <dl class="mt-2 grid grid-cols-2 gap-2 text-sm">
              <div class="text-heading">
                <dt>Hombres</dt>
                <dd class="font-semibold tabular-nums">{{ number.format(roundedShare(population.men, population.population)) }} %</dd>
              </div>
              <div class="text-right text-heading">
                <dt>Mujeres</dt>
                <dd class="font-semibold tabular-nums">{{ number.format(100 - roundedShare(population.men, population.population)) }} %</dd>
              </div>
            </dl>
            <p class="mt-3 text-sm leading-relaxed">
              De cada 100 habitantes, aproximadamente <strong>{{ Math.round(population.under15Share) }}</strong> tienen menos de 15 años.
            </p>
          </figure>
        </section>

        <section v-else-if="activeSection === 'distribucion'" class="py-5" aria-labelledby="distribucion-poblacion">
          <h2 id="distribucion-poblacion" class="text-xl font-semibold">¿Dónde vive más gente?</h2>
          <p v-if="scope.level === 'municipality'" class="mt-2 text-sm">El mapa muestra el límite municipal. La distribución por comunidades requiere datos georreferenciados que aún no están publicados.</p>
          <a href="#simred-map-panel" class="mt-2 inline-flex min-h-10 items-center text-sm font-medium text-brand-navy underline underline-offset-3">Ir al mapa territorial</a>

          <figure v-if="municipalityComparison[0]" class="mt-4" aria-labelledby="comparacion-municipal-poblacion">
            <h3 id="comparacion-municipal-poblacion" class="text-base font-semibold">Población por municipio</h3>
            <figcaption class="mt-1 text-xs text-body">Habitantes, de mayor a menor. {{ demoLabel }} · {{ sampleYear }}.</figcaption>
            <p class="mt-3 text-sm leading-relaxed">
              {{ municipalityComparison[0].name }} figura al frente de la comparación con {{ number.format(share(municipalityComparison[0].count, population.population)) }} % de la población del ámbito en este escenario.
            </p>
            <table id="simred-population-rank" class="mt-3 w-full border-collapse text-sm">
              <caption class="sr-only">Habitantes por municipio. {{ demoLabel }}.</caption>
              <thead class="border-b border-border-soft bg-surface-soft text-heading">
                <tr>
                  <th scope="col" class="px-2 py-2 text-left">Municipio</th>
                  <th scope="col" class="w-1/3 px-2 py-2 text-right">Habitantes</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="entry in rankedMunicipalities" :key="entry.id" class="border-b border-border-soft">
                  <th scope="row" class="px-2 text-left font-medium">
                    <button type="button" class="min-h-10 py-1 text-left text-brand-navy underline underline-offset-3" @click="emit('select', entry.id)">{{ entry.name }}</button>
                  </th>
                  <td class="px-2 py-2 text-right font-medium tabular-nums">
                    {{ number.format(entry.count) }}
                    <span aria-hidden="true" class="mt-1 block h-2 bg-brand-cream"><span class="block h-full bg-brand-navy" :style="{ width: share(entry.count, municipalityComparison[0].count) + '%' }" /></span>
                  </td>
                </tr>
              </tbody>
            </table>
            <button
              v-if="municipalityComparison.length > visibleRankingLimit"
              type="button"
              class="mt-2 inline-flex min-h-10 items-center text-sm font-medium text-brand-navy underline underline-offset-3"
              aria-controls="simred-population-rank"
              :aria-expanded="showFullRanking"
              @click="showFullRanking = !showFullRanking"
            >
              {{ showFullRanking ? "Ver los " + visibleRankingLimit + " primeros" : "Ver los " + municipalityComparison.length + " municipios" }}
            </button>
          </figure>
        </section>

        <section v-else-if="featuredAgeGroup" class="py-5" aria-labelledby="poblacion-segmento">
          <h2 id="poblacion-segmento" class="text-xl font-semibold">{{ featuredAgeGroup.title }}</h2>
          <figure aria-labelledby="poblacion-segmento">
            <figcaption class="mt-1 text-xs text-body">Habitantes según edad en años. {{ demoLabel }} · {{ sampleYear }}.</figcaption>
            <p class="mt-3 text-sm leading-relaxed">
              De cada 100 habitantes, cerca de <strong>{{ number.format(Math.round(share(featuredAgeGroup.total, population.population))) }}</strong> {{ featuredAgeGroup.label }}.
            </p>
            <ul class="mt-3 space-y-3 border-t border-border-soft pt-3">
              <li v-for="group in featuredAgeGroup.groups" :key="group.label" class="grid grid-cols-[4.7rem_minmax(0,1fr)_auto] items-center gap-x-2 text-sm">
                <span class="text-heading">{{ group.label }}</span>
                <span aria-hidden="true" class="block h-2.5 bg-brand-cream"><span class="block h-full bg-brand-navy" :style="{ width: share(group.total, population.population) + '%' }" /></span>
                <span class="text-right font-medium tabular-nums">{{ number.format(group.total) }} <span class="text-xs text-body">({{ number.format(share(group.total, population.population)) }} %)</span></span>
              </li>
            </ul>
          </figure>
        </section>

        <section v-else-if="activeSection === 'edades'" class="py-5" aria-labelledby="estructura-poblacion">
          <h2 id="estructura-poblacion" class="text-xl font-semibold">Estructura por edad y sexo</h2>
          <figure v-if="largestAgeGroup" class="mt-4" aria-labelledby="poblacion-por-edad">
            <h3 id="poblacion-por-edad" class="text-base font-semibold">Habitantes por grupo de edad</h3>
            <figcaption class="mt-1 text-xs text-body">{{ demoLabel }} · {{ sampleYear }}. Edad en años.</figcaption>
            <ul class="mt-3 space-y-2">
              <li v-for="entry in ageRows" :key="entry.label" class="grid grid-cols-[5.2rem_minmax(0,1fr)_auto] items-center gap-x-2 text-sm">
                <span class="text-heading">{{ entry.label }}</span>
                <span aria-hidden="true" class="block h-2.5 bg-brand-cream"><span class="block h-full bg-brand-navy" :style="{ width: share(entry.total, largestAgeGroup.total) + '%' }" /></span>
                <span class="text-right font-medium tabular-nums">{{ number.format(entry.total) }}</span>
              </li>
            </ul>
            <p class="mt-3 text-sm leading-relaxed">El grupo de {{ largestAgeGroup.label }} años reúne la mayor proporción de habitantes, {{ number.format(share(largestAgeGroup.total, population.population)) }} %.</p>
          </figure>

          <figure class="mt-6 border-t border-border-soft pt-4" aria-labelledby="piramide-poblacion">
            <h3 id="piramide-poblacion" class="text-base font-semibold">Pirámide poblacional</h3>
            <figcaption class="mt-1 text-xs text-body">Personas por sexo y edad, con la misma escala a ambos lados. {{ demoLabel }} · {{ sampleYear }}.</figcaption>
            <table class="mt-3 w-full table-fixed border-collapse text-sm">
              <caption class="sr-only">Pirámide de población por edad y sexo, en personas. {{ demoLabel }}.</caption>
              <thead class="border-b border-border-soft text-heading">
                <tr>
                  <th scope="col" class="w-[37%] px-2 pb-2 text-right">Hombres</th>
                  <th scope="col" class="w-[26%] px-1 pb-2 text-center">Edad</th>
                  <th scope="col" class="w-[37%] px-2 pb-2 text-left">Mujeres</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="entry in ageRows.slice().reverse()" :key="entry.label" class="border-b border-border-soft">
                  <td class="px-2 py-2 text-right tabular-nums">
                    <span>{{ number.format(entry.men) }}</span>
                    <span aria-hidden="true" class="mt-1 ml-auto block h-2.5 bg-brand-navy" :style="{ width: share(entry.men, pyramidMaximum) + '%' }" />
                  </td>
                  <th scope="row" class="px-1 py-2 text-center font-medium text-heading">{{ entry.label }}</th>
                  <td class="px-2 py-2 text-left tabular-nums">
                    <span>{{ number.format(entry.women) }}</span>
                    <span aria-hidden="true" class="mt-1 block h-2.5 bg-brand-copper-dark" :style="{ width: share(entry.women, pyramidMaximum) + '%' }" />
                  </td>
                </tr>
              </tbody>
            </table>
          </figure>
        </section>

        <section v-else-if="activeSection === 'evolucion'" class="py-5" aria-labelledby="evolucion-poblacion">
          <h2 id="evolucion-poblacion" class="text-xl font-semibold">Evolución poblacional</h2>
          <figure aria-labelledby="evolucion-poblacion">
            <figcaption class="mt-1 text-xs text-body">Habitantes de {{ sampleYears[0] }} a {{ sampleYear }}. {{ demoLabel }}.</figcaption>
            <svg viewBox="0 0 400 136" class="mt-3 w-full max-w-xl text-brand-navy" aria-hidden="true">
              <g v-for="tick in trendTicks" :key="tick.value">
                <line x1="64" :y1="tick.y" x2="380" :y2="tick.y" stroke="var(--color-border-soft)" />
                <text x="58" :y="tick.y + 3" text-anchor="end" font-size="11" fill="currentColor">{{ number.format(tick.value) }}</text>
              </g>
              <polyline fill="none" stroke="currentColor" stroke-width="2" :points="trendPoints.map(({ x, y }) => x + ',' + y).join(' ')" />
              <g v-for="point in trendPoints" :key="point.year">
                <circle :cx="point.x" :cy="point.y" r="3" fill="currentColor" />
                <text :x="point.x" y="130" text-anchor="middle" font-size="12" fill="currentColor">{{ point.year }}</text>
              </g>
            </svg>
            <table class="mt-2 w-full border-collapse text-sm">
              <caption class="sr-only">Valores de la serie poblacional. {{ demoLabel }}.</caption>
              <thead class="border-b border-border-soft bg-surface-soft text-heading">
                <tr>
                  <th scope="col" class="px-3 py-2 text-left">Año</th>
                  <th scope="col" class="px-3 py-2 text-right">Habitantes</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="entry in population.history" :key="entry.year" class="border-b border-border-soft">
                  <th scope="row" class="px-3 py-2 text-left font-normal">{{ entry.year }}</th>
                  <td class="px-3 py-2 text-right tabular-nums">{{ number.format(entry.population) }}</td>
                </tr>
              </tbody>
            </table>
          </figure>
          <p v-if="growth !== null" class="mt-3 text-sm leading-relaxed">
            Entre {{ sampleYears[0] }} y {{ sampleYear }}, la población
            <template v-if="growth === 0">se mantuvo estable.</template>
            <template v-else>{{ growth > 0 ? "aumentó" : "disminuyó" }} {{ number.format(Math.abs(growth)) }} %.</template>
          </p>
        </section>

        <section v-else-if="activeSection === 'migracion'" class="py-5" aria-labelledby="migracion-poblacion">
          <h2 id="migracion-poblacion" class="text-xl font-semibold">Migración</h2>
          <p class="mt-1 text-xs text-body">{{ demoLabel }} · {{ sampleYear }}.</p>
          <p class="mt-2 text-sm">Movimientos residenciales ilustrativos entre La Paz y el resto del país.</p>
          <dl class="mt-4 text-sm">
            <div class="flex justify-between gap-4 border-b border-border-soft py-2">
              <dt>Llegadas</dt><dd class="text-right tabular-nums">{{ number.format(population.arrived) }} personas</dd>
            </div>
            <div class="flex justify-between gap-4 border-b border-border-soft py-2">
              <dt>Salidas</dt><dd class="text-right tabular-nums">{{ number.format(population.departed) }} personas</dd>
            </div>
            <div class="flex justify-between gap-4 border-b border-border-soft py-2">
              <dt>Saldo migratorio</dt><dd class="text-right tabular-nums">{{ number.format(population.arrived - population.departed) }} personas</dd>
            </div>
          </dl>
          <p class="mt-3 text-sm">
            <template v-if="population.arrived === population.departed">Llegó la misma cantidad de personas que salió.</template>
            <template v-else>Hubo {{ number.format(Math.abs(population.arrived - population.departed)) }} {{ population.arrived > population.departed ? "llegadas más que salidas" : "salidas más que llegadas" }}.</template>
          </p>
        </section>

        <section v-else-if="activeSection === 'vivienda'" class="py-5" aria-labelledby="hogares-poblacion">
          <h2 id="hogares-poblacion" class="text-xl font-semibold">Hogares y vivienda</h2>
          <p class="mt-1 text-xs text-body">{{ demoLabel }} · {{ sampleYear }}.</p>
          <dl class="mt-4 text-sm">
            <div class="flex justify-between gap-4 border-b border-border-soft py-2">
              <dt>Hogares</dt><dd class="text-right tabular-nums">{{ number.format(population.households) }}</dd>
            </div>
            <div class="flex justify-between gap-4 border-b border-border-soft py-2">
              <dt>Viviendas</dt><dd class="text-right tabular-nums">{{ number.format(population.dwellings) }}</dd>
            </div>
            <div class="flex justify-between gap-4 border-b border-border-soft py-2">
              <dt>Personas por hogar</dt><dd class="text-right tabular-nums">{{ number.format(population.population / population.households) }}</dd>
            </div>
          </dl>
          <p class="mt-3 text-sm">En este escenario vive un promedio de {{ number.format(population.population / population.households) }} personas por hogar.</p>
        </section>

        <section v-else class="py-5" aria-labelledby="poblacion-urbana-rural">
          <h2 id="poblacion-urbana-rural" class="text-xl font-semibold">Distribución urbana y rural</h2>
          <figure aria-labelledby="poblacion-urbana-rural">
            <figcaption class="mt-1 text-xs text-body">Habitantes por área de residencia. {{ demoLabel }} · {{ sampleYear }}.</figcaption>
            <ul class="mt-4 space-y-3 border-t border-border-soft pt-3">
              <li v-for="row in residences" :key="row.label" class="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-x-2 text-sm sm:grid-cols-[4.5rem_minmax(0,1fr)_auto]">
                <span class="text-heading">{{ row.label }}</span>
                <span aria-hidden="true" class="block h-2.5 bg-brand-cream"><span class="block h-full" :class="row.color" :style="{ width: row.percent + '%' }" /></span>
                <span class="text-right font-medium tabular-nums">{{ number.format(row.value) }} <span class="text-xs text-body">({{ number.format(row.percent) }} %)</span></span>
              </li>
            </ul>
            <p v-if="urbanResidentsPerHundred !== null" class="mt-3 text-sm leading-relaxed">
              De cada 100 habitantes, aproximadamente <strong>{{ number.format(urbanResidentsPerHundred) }}</strong> viven en áreas urbanas y <strong>{{ number.format(100 - urbanResidentsPerHundred) }}</strong> en áreas rurales.
            </p>
          </figure>
          <p v-if="scope.level === 'municipality'" class="mt-2 text-sm text-body">El dato corresponde al municipio completo. El desglose por comunidades requiere datos georreferenciados adicionales.</p>
        </section>
      </template>

      <section v-else-if="thematicReport" class="py-5" aria-labelledby="indicadores-tematicos">
        <h2 id="indicadores-tematicos" class="text-xl font-semibold">Indicadores de demostración</h2>
        <p class="mt-1 text-xs text-body">Fuente: escenario sintético reproducible. Periodo de referencia: {{ sampleYear }}.</p>
        <p class="mt-2 text-sm text-body">{{ thematicReport.description }}</p>
        <div class="mt-4 border-l-2 border-brand-copper px-3 py-1">
          <h3 class="text-sm font-semibold text-heading">¿Qué nos dicen estos datos?</h3>
          <p class="mt-1 text-sm leading-relaxed text-body">{{ thematicReport.interpretation }}</p>
        </div>
        <table class="mt-4 w-full border-collapse text-sm">
          <caption class="sr-only">Indicadores de {{ scope.name }}, {{ sampleYear }}. {{ demoLabel }}.</caption>
          <thead class="border-y border-border-soft bg-surface-soft text-heading">
            <tr>
              <th scope="col" class="px-3 py-2 text-left">Indicador</th>
              <th scope="col" class="px-3 py-2 text-right">Valor</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="{ label, unit, value } in thematicReport.rows" :key="label" class="border-b border-border-soft">
              <th scope="row" class="px-3 py-3 text-left font-medium text-heading">{{ label }}</th>
              <td class="min-w-24 px-3 py-3 text-right">
                <span class="font-semibold text-heading tabular-nums">{{ value === null ? "N/D" : number.format(value) }}</span>
                <span class="mt-1 block text-xs text-body">{{ unit }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <p v-else class="mt-4 text-sm text-body">No hay municipios del catálogo disponibles para este ámbito de consulta.</p>
    </template>
  </div>
</template>
