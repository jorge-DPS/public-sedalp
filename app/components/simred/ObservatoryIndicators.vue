<script setup lang="ts">
import {
  ageBands,
  calculateDemonstrationIndicator,
  demonstrationMunicipality,
  sampleYear,
  sampleYears,
  sumDemonstration,
  thematicIndicators,
  type DemonstrationTopic,
} from "~/data/simred/demonstration";
import type { Territory, TerritoryContext } from "~/types/observatory";

const props = defineProps<{
  topic: DemonstrationTopic;
  scope: TerritoryContext;
  municipalities: readonly Pick<Territory, "id" | "name">[];
  enabled: boolean;
}>();

const emit = defineEmits<{ select: [id: number] }>();
const number = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 1 });
const populationSections = [
  { id: "poblacion-resumen", label: "Resumen" },
  { id: "poblacion-distribucion", label: "Distribución territorial" },
  { id: "poblacion-edades", label: "Edad y sexo" },
  { id: "poblacion-evolucion", label: "Evolución" },
  { id: "poblacion-migracion", label: "Migración" },
  { id: "poblacion-hogares", label: "Hogares y vivienda" },
];

const municipalityIds = computed(() => [...new Set(props.municipalities.map(({ id }) => id))]);
const dataset = computed(() => props.enabled ? municipalityIds.value.map(demonstrationMunicipality) : []);
const population = computed(() => sumDemonstration(dataset.value, (entry) => entry.population));
const households = computed(() => sumDemonstration(dataset.value, (entry) => entry.households));
const dwellings = computed(() => sumDemonstration(dataset.value, (entry) => entry.dwellings));
const ages = computed(() => ageBands.map((label, index) => ({
  label,
  men: sumDemonstration(dataset.value, (entry) => entry.ages[index]?.men ?? 0),
  women: sumDemonstration(dataset.value, (entry) => entry.ages[index]?.women ?? 0),
})));
const largestAgeGroup = computed(() => Math.max(1, ...ages.value.flatMap(({ men, women }) => [men, women])));
const women = computed(() => sumDemonstration(ages.value, (entry) => entry.women));
const men = computed(() => sumDemonstration(ages.value, (entry) => entry.men));
const under15 = computed(() => (ages.value[0]?.men ?? 0) + (ages.value[0]?.women ?? 0));
const under15Share = computed(() => population.value ? Math.round(under15.value / population.value * 100) : 0);
const householdSize = computed(() => households.value ? population.value / households.value : null);
const arrived = computed(() => sumDemonstration(dataset.value, (entry) => entry.arrived));
const departed = computed(() => sumDemonstration(dataset.value, (entry) => entry.departed));
const series = computed(() => sampleYears.map((year, index) => ({
  year,
  population: sumDemonstration(dataset.value, (entry) => entry.history[index]?.population ?? 0),
})));
const trendMaximum = computed(() => {
  const highest = Math.max(1, ...series.value.map((entry) => entry.population));
  const rounding = 10 ** Math.floor(Math.log10(highest));
  return Math.ceil(highest / rounding) * rounding;
});
const trendTicks = computed(() => [0, 0.5, 1].map((fraction) => ({
  value: trendMaximum.value * fraction,
  y: 103 - fraction * 80,
})));
const trendPoints = computed(() => series.value.map(({ year, population: value }) => ({
  year,
  x: 64 + (year - sampleYears[0]) / (sampleYear - sampleYears[0]) * 310,
  y: 103 - value / trendMaximum.value * 80,
})));
const ageShares = computed(() => Object.fromEntries(dataset.value.map((entry) => {
  const group = entry.ages[0]!;
  return [entry.id, (group.men + group.women) / entry.population * 100];
})));
const sharesByMunicipality = computed(() => {
  const names = new Map(props.municipalities.map(({ id, name }) => [id, name]));
  return dataset.value.map(({ id }) => ({ id, name: names.get(id)!, value: ageShares.value[id]! }))
    .sort((left, right) => left.name.localeCompare(right.name, "es-BO"));
});
const thematicReport = computed(() => {
  if (props.topic === "poblacion") return;
  const report = thematicIndicators[props.topic];
  return {
    description: report.description,
    rows: report.indicators.map((entry) => ({
      label: entry.label,
      unit: entry.unit,
      value: calculateDemonstrationIndicator(entry, dataset.value),
    })),
  };
});
</script>

<template>
  <div class="min-w-0">
    <section v-if="!enabled" class="border-t border-border-soft py-5" aria-labelledby="indicadores-en-preparacion">
      <h2 id="indicadores-en-preparacion" class="text-lg font-semibold">Información en preparación</h2>
      <p class="mt-2 text-sm text-body">Todavía no hay indicadores oficiales publicados para este tema.</p>
    </section>

    <template v-else>
      <p class="border-l-4 border-brand-copper-dark bg-brand-cream px-4 py-3 text-sm font-semibold text-heading">
        Datos de demostración — no oficiales
      </p>
      <p class="mt-2 text-xs leading-relaxed text-muted">Fuente: escenario sintético reproducible. Periodo de referencia: {{ sampleYear }}.</p>

      <p v-if="!dataset.length" class="mt-6 text-sm text-body">No hay municipios del catálogo disponibles para este ámbito de consulta.</p>

      <template v-else-if="topic === 'poblacion'">
        <nav class="mt-5 border-y border-border-soft py-1" aria-label="Secciones de población">
          <ul class="flex flex-wrap gap-x-5">
            <li v-for="item in populationSections" :key="item.id">
              <a :href="`#${item.id}`" class="inline-flex min-h-10 items-center text-sm font-medium text-heading underline underline-offset-3">
                {{ item.label }}
              </a>
            </li>
          </ul>
        </nav>

        <section id="poblacion-resumen" class="scroll-mt-28 py-6" aria-labelledby="resumen-poblacion">
          <h2 id="resumen-poblacion" class="text-xl font-semibold">Resumen de población</h2>
          <dl class="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-border-soft py-4 sm:grid-cols-4">
            <div>
              <dt class="text-sm text-body">Habitantes</dt>
              <dd class="mt-1 text-2xl font-semibold text-heading tabular-nums">{{ number.format(population) }}</dd>
            </div>
            <div>
              <dt class="text-sm text-body">Mujeres</dt>
              <dd class="mt-1 text-xl font-semibold text-heading tabular-nums">{{ number.format(women) }}</dd>
            </div>
            <div>
              <dt class="text-sm text-body">Hombres</dt>
              <dd class="mt-1 text-xl font-semibold text-heading tabular-nums">{{ number.format(men) }}</dd>
            </div>
            <div>
              <dt class="text-sm text-body">Hogares</dt>
              <dd class="mt-1 text-xl font-semibold text-heading tabular-nums">{{ number.format(households) }}</dd>
            </div>
          </dl>
          <p class="mt-4 text-sm leading-relaxed">
            En este escenario, de cada 100 habitantes aproximadamente <strong>{{ number.format(under15Share) }}</strong> tienen menos de 15 años.
          </p>
          <p class="mt-2 text-sm leading-relaxed">Densidad poblacional: no disponible. El escenario carece de una superficie de referencia compatible.</p>
        </section>

        <section id="poblacion-distribucion" class="scroll-mt-28 border-t border-border-soft py-6" aria-labelledby="distribucion-poblacion">
          <h2 id="distribucion-poblacion" class="text-lg font-semibold">Distribución territorial</h2>
          <p v-if="scope.level === 'municipality'" class="mt-2 text-sm leading-relaxed">El mapa muestra el límite municipal. La distribución dentro del municipio está en preparación.</p>
          <p v-else class="mt-2 text-sm leading-relaxed">Proporción de habitantes de 0 a 14 años por municipio, en porcentaje.</p>
          <div class="mt-4">
            <ClientOnly>
              <LazyObservatoryMap
                level="municipality"
                :scope="scope"
                :visible-ids="municipalityIds"
                :thematic-values="scope.level === 'municipality' ? undefined : ageShares"
                @select="emit('select', $event)"
              />
              <template #fallback>
                <p class="grid min-h-72 place-items-center bg-surface-soft text-sm">Cargando mapa territorial…</p>
              </template>
            </ClientOnly>
          </div>
          <details v-if="scope.level !== 'municipality'" class="mt-3 border-b border-border-soft pb-2">
            <summary class="cursor-pointer px-1 py-2 text-sm font-medium text-heading underline underline-offset-3">Consultar valores por municipio</summary>
            <table class="my-2 w-full border-collapse text-sm">
              <caption class="sr-only">Población de 0 a 14 años por municipio. Datos de demostración, {{ sampleYear }}.</caption>
              <thead class="border-b border-border-soft bg-surface-soft text-heading">
                <tr>
                  <th scope="col" class="px-3 py-2 text-left">Municipio</th>
                  <th scope="col" class="px-3 py-2 text-right">% de habitantes</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="entry in sharesByMunicipality" :key="entry.id" class="border-b border-border-soft">
                  <th scope="row" class="px-3 py-2 text-left font-normal">{{ entry.name }}</th>
                  <td class="px-3 py-2 text-right tabular-nums">{{ number.format(entry.value) }} %</td>
                </tr>
              </tbody>
            </table>
          </details>
        </section>

        <div class="grid gap-x-8 xl:grid-cols-2">
          <section id="poblacion-edades" class="min-w-0 scroll-mt-28 border-t border-border-soft py-6" aria-labelledby="estructura-poblacion">
            <h2 id="estructura-poblacion" class="text-lg font-semibold">Estructura por edad y sexo</h2>
            <p class="mt-2 text-sm">Personas por grupo de edad, {{ sampleYear }}.</p>
            <table class="mt-4 w-full table-fixed border-collapse text-sm">
              <caption class="sr-only">Pirámide de población por edad y sexo, en personas.</caption>
              <thead class="border-b border-border-soft text-heading">
                <tr>
                  <th scope="col" class="w-[38%] px-2 pb-2 text-right">Hombres</th>
                  <th scope="col" class="w-[24%] px-1 pb-2 text-center">Edad</th>
                  <th scope="col" class="w-[38%] px-2 pb-2 text-left">Mujeres</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="entry in ages.slice().reverse()" :key="entry.label" class="border-b border-border-soft">
                  <td class="px-2 py-2 text-right tabular-nums">
                    <span>{{ number.format(entry.men) }}</span>
                    <div aria-hidden="true" class="mt-1 ml-auto h-2 bg-brand-navy" :style="{ width: `${entry.men / largestAgeGroup * 100}%` }" />
                  </td>
                  <th scope="row" class="px-1 py-2 text-center font-medium text-heading">{{ entry.label }}</th>
                  <td class="px-2 py-2 text-left tabular-nums">
                    <span>{{ number.format(entry.women) }}</span>
                    <div aria-hidden="true" class="mt-1 h-2 bg-brand-copper-dark" :style="{ width: `${entry.women / largestAgeGroup * 100}%` }" />
                  </td>
                </tr>
              </tbody>
            </table>
            <p class="mt-2 text-xs text-muted">Los grupos de edad se expresan en años.</p>
          </section>

          <section id="poblacion-evolucion" class="min-w-0 scroll-mt-28 border-t border-border-soft py-6" aria-labelledby="evolucion-poblacion">
            <h2 id="evolucion-poblacion" class="text-lg font-semibold">Evolución poblacional</h2>
            <p class="mt-2 text-sm">Habitantes en los periodos de referencia, {{ sampleYears[0] }} a {{ sampleYear }}.</p>
            <svg viewBox="0 0 400 126" class="mt-3 w-full max-w-xl text-brand-navy" aria-hidden="true">
              <g v-for="tick in trendTicks" :key="tick.value">
                <line x1="60" :y1="tick.y" x2="380" :y2="tick.y" stroke="var(--color-border-soft)" />
                <text x="54" :y="tick.y + 3" text-anchor="end" font-size="10" fill="currentColor">{{ number.format(tick.value) }}</text>
              </g>
              <polyline
                fill="none" stroke="currentColor" stroke-width="2"
                :points="trendPoints.map(({ x, y }) => `${x},${y}`).join(' ')"
              />
              <g v-for="point in trendPoints" :key="point.year">
                <circle :cx="point.x" :cy="point.y" r="3" fill="currentColor" />
                <text :x="point.x" y="120" text-anchor="middle" font-size="11" fill="currentColor">{{ point.year }}</text>
              </g>
            </svg>
            <table class="mt-2 w-full border-collapse text-sm">
              <caption class="sr-only">Valores de la serie poblacional de demostración.</caption>
              <thead class="border-b border-border-soft bg-surface-soft text-heading">
                <tr>
                  <th scope="col" class="px-3 py-2 text-left">Año</th>
                  <th scope="col" class="px-3 py-2 text-right">Habitantes</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="entry in series" :key="entry.year" class="border-b border-border-soft">
                  <th scope="row" class="px-3 py-2 text-left font-normal">{{ entry.year }}</th>
                  <td class="px-3 py-2 text-right tabular-nums">{{ number.format(entry.population) }}</td>
                </tr>
              </tbody>
            </table>
          </section>

          <section id="poblacion-migracion" class="scroll-mt-28 border-t border-border-soft py-6" aria-labelledby="migracion-poblacion">
            <h2 id="migracion-poblacion" class="text-lg font-semibold">Migración</h2>
            <p class="mb-3 mt-2 text-sm">Movimientos residenciales ilustrativos entre La Paz y el resto del país en {{ sampleYear }}.</p>
            <dl class="text-sm">
              <div class="flex justify-between gap-4 border-b border-border-soft py-2">
                <dt>Llegadas</dt>
                <dd class="text-right tabular-nums">{{ number.format(arrived) }} personas</dd>
              </div>
              <div class="flex justify-between gap-4 border-b border-border-soft py-2">
                <dt>Salidas</dt>
                <dd class="text-right tabular-nums">{{ number.format(departed) }} personas</dd>
              </div>
              <div class="flex justify-between gap-4 border-b border-border-soft py-2">
                <dt>Saldo migratorio</dt>
                <dd class="text-right tabular-nums">{{ number.format(arrived - departed) }} personas</dd>
              </div>
            </dl>
          </section>

          <section id="poblacion-hogares" class="scroll-mt-28 border-t border-border-soft py-6" aria-labelledby="hogares-poblacion">
            <h2 id="hogares-poblacion" class="text-lg font-semibold">Hogares y vivienda</h2>
            <p class="mb-3 mt-2 text-sm">Viviendas, hogares y tamaño medio en {{ sampleYear }}.</p>
            <dl class="text-sm">
              <div class="flex justify-between gap-4 border-b border-border-soft py-2">
                <dt>Hogares</dt>
                <dd class="text-right tabular-nums">{{ number.format(households) }}</dd>
              </div>
              <div class="flex justify-between gap-4 border-b border-border-soft py-2">
                <dt>Viviendas</dt>
                <dd class="text-right tabular-nums">{{ number.format(dwellings) }}</dd>
              </div>
              <div class="flex justify-between gap-4 border-b border-border-soft py-2">
                <dt>Personas por hogar</dt>
                <dd class="text-right tabular-nums">{{ householdSize === null ? "N/D" : number.format(householdSize) }}</dd>
              </div>
            </dl>
          </section>
        </div>
      </template>

      <section v-else-if="thematicReport" class="py-6" aria-labelledby="indicadores-tematicos">
        <h2 id="indicadores-tematicos" class="text-xl font-semibold">Indicadores de demostración</h2>
        <p class="mt-2 text-sm text-body">{{ thematicReport.description }}</p>
        <table class="mt-4 w-full border-collapse text-sm">
          <caption class="sr-only">Indicadores de demostración de {{ scope.name }}, {{ sampleYear }}.</caption>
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
                <span class="mt-1 block text-xs text-muted">{{ unit }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>
  </div>
</template>
