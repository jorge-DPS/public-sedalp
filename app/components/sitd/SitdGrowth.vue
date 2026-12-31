<script setup lang="ts">
import { municipalName, type MatrixRow, type MunicipalRow } from "~/utils/populationStats";

/** Crecimiento del departamento o de un municipio: las líneas y la variación entre censos cambian juntas. */
const props = defineProps<{ department: MatrixRow[]; municipalities: MunicipalRow[]; years: number[]; /** «provincia Larecaja»: otro territorio en lugar del departamento, sin selector. */ place?: string }>();
const DEPARTMENT = 0;
const chosen = ref(DEPARTMENT);
const territories = computed(() => [
  { id: DEPARTMENT, name: "Departamento de La Paz" },
  ...props.municipalities.map((row) => ({ id: row.id, name: municipalName(row.name) })).sort((a, b) => a.name.localeCompare(b.name, "es-BO")),
]);
const municipality = computed(() => props.municipalities.find((row) => row.id === chosen.value));
const rows = computed(() => municipality.value?.matrix ?? props.department);
const place = computed(() => municipality.value ? `municipio de ${municipalName(municipality.value.name)}` : props.place ?? "departamento de La Paz");
/** Sin habitantes urbanos, la línea total queda debajo de la rural. */
const lead = computed(() => "Pase el cursor por un punto para ver su tasa, cantidad y porcentaje." + (props.place && props.department[0]?.cells.every((cell) => !cell.count) ? " No hay población urbana: el total y la rural son la misma línea." : ""));
</script>

<template>
  <SitdBlock :title="`Crecimiento de la población, ${years[0]} a ${years.at(-1)}`" :lead="lead">
    <template v-if="municipalities.length" #controls><SitdTerritorySelect v-model="chosen" label="Territorio" :rows="territories" class="w-full sm:w-[300px]" /></template>
    <SitdGrowthLines class="mt-5" :title="`Población total, urbana y rural, ${place}`" :rows="rows" />
    <SitdVariation class="mt-10" :title="`Variación de habitantes, ${place}`" :rows="rows" />
  </SitdBlock>
</template>
