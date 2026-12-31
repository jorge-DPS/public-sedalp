<script setup lang="ts">
import type { Population } from "~/composables/usePopulation";
import { regionNote, regionRows, share } from "~/utils/populationStats";
import { count } from "~/utils/simredFormat";

/** Las regiones comparadas y, de la elegida, su parte urbana y rural. */
const props = defineProps<{ regions: Population["regions"]; year: number }>();
const rows = computed(() => regionRows(props.regions));
const chosen = ref(rows.value[0]?.id);
const region = computed(() => rows.value.find((row) => row.id === chosen.value) ?? rows.value[0]!);
const source = computed(() => `Fuente: INE, Censo ${props.year}.`);
const bars = computed(() => rows.value.map((row) => ({
  id: row.id, name: row.name, value: row.people, text: count(row.people),
  lines: [`${count(row.people)} habitantes`, `Crecimiento desde el censo anterior: ${row.growth === undefined ? "—" : share(row.growth)}`],
})));
const people = (value?: number) => value === undefined ? "—" : count(value);
</script>

<template>
  <SitdTheme title="Regiones">
    <template #icons><slot /></template>
    <template #figures>
      <SitdTerritorySelect v-model="chosen" label="Región" :rows="rows" />
      <SitdAreaRing :name="region.name" :urban="region.urban" :rural="region.rural" :source="source" />
    </template>
    <div>
      <h4 class="text-balance text-[18.5px] font-semibold leading-snug">Población por región, {{ year }}</h4>
      <p class="mt-1.5 text-[15px] text-body">Elija una barra para ver su área urbana y rural.</p>
      <SitdRankBars v-model="chosen" class="mt-2" title="Población" :rows="bars" :description="`Barras con la población de cada región en el Censo ${year}. Los valores están en la tabla que sigue.`" />
      <div class="sr-only"><table>
        <caption>Población por región, {{ year }}</caption>
        <thead><tr><th scope="col">Región</th><th scope="col">Habitantes</th><th scope="col">Área urbana</th><th scope="col">Área rural</th></tr></thead>
        <tbody><tr v-for="row in rows" :key="row.id"><th scope="row">{{ row.name }}</th><td>{{ count(row.people) }}</td><td>{{ people(row.urban) }}</td><td>{{ people(row.rural) }}</td></tr></tbody>
      </table></div>
      <p class="mt-4 max-w-[70ch] text-[15.5px] leading-relaxed text-body">{{ regionNote(rows) }}</p>
      <p class="mt-1.5 text-sm text-body">{{ source }}</p>
    </div>
  </SitdTheme>
</template>
