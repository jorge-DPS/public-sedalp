<script setup lang="ts">
import { mostPeopled, mostUrban, municipalCounts, municipalYear, type MunicipalRow } from "~/utils/populationStats";

/** Población urbana y rural de los municipios en el censo elegido; la lista completa queda plegada. */
const props = defineProps<{ rows: MunicipalRow[]; regions: { id: number; name: string }[]; years: number[]; /** «de la provincia Larecaja»: otro territorio en lugar del departamento. */ group?: string; /** Municipio destacado. */ current?: number }>();
const TOP = 8;
const year = ref(props.years.at(-1)!);
const all = computed(() => municipalYear(props.rows, year.value));
const bars = computed(() => props.group ? mostPeopled(all.value, TOP, props.current) : mostUrban(all.value, TOP));
const lead = computed(() => {
  if (!props.group) return `Los ${TOP} municipios con más población urbana en ${year.value}.`;
  return props.rows.length > TOP ? `Los ${TOP} municipios ${props.group} con más habitantes en ${year.value}${props.current && !mostPeopled(all.value, TOP).some((row) => row.id === props.current) ? ", con el de esta página al final" : ""}.` : `Los ${props.rows.length} municipios ${props.group} en ${year.value}, del más poblado al menos poblado.`;
});
const open = ref(false);
const list = useId();
</script>

<template>
  <SitdBlock title="Población urbana y rural por municipio" :lead="lead">
    <template #controls><SitdSegments v-model="year" label="Censo" :options="years.map((value) => ({ value, label: String(value) }))" /></template>
    <div :class="['mt-6 grid gap-x-14 gap-y-8', group ? '' : 'xl:grid-cols-[minmax(0,1fr)_250px]']">
      <SitdMunicipalBars :rows="bars" :year="year" :current="current" />
      <ul v-if="current === undefined" :class="['grid content-center gap-x-6 gap-y-6', group ? '@[30rem]:grid-cols-3' : 'sm:max-xl:grid-cols-3']" aria-live="polite">
        <li v-for="item in municipalCounts(all)" :key="item.text" class="text-base leading-snug text-body"><b class="block text-[40px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-brand-navy">{{ item.value }}</b>&#32;<span class="mt-1.5 block">{{ item.text }}</span></li>
      </ul>
    </div>
    <button type="button" class="mt-8 min-h-11 rounded-button border border-brand-navy px-5 text-[15px] font-semibold hover:bg-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-copper" :aria-expanded="open" :aria-controls="list" @click="open = !open">{{ rows.length > TOP ? `${open ? "Ocultar" : "Ver"} los ${rows.length} municipios` : open ? "Ocultar cantidades y tasas" : "Ver cantidades y tasas" }}</button>
    <div v-show="open" :id="list" class="mt-6"><SitdMunicipalList v-if="open" :rows="all" :regions="regions" :year="year" /></div>
  </SitdBlock>
</template>
