<script setup lang="ts">
import { municipalNote, municipalYear, plain, share, type MatrixCell, type MunicipalRow } from "~/utils/populationStats";
import { count } from "~/utils/simredFormat";

/** Urbanización y ruralidad de cada municipio: el elegido, los más urbanos y la lista completa, con censo, región y buscador. */
const props = defineProps<{ rows: MunicipalRow[]; regions: { id: number; name: string }[]; years: number[]; source: string }>();
/** Más barras no se leen en un celular; la lista los tiene todos. */
const TOP = 10;

const year = ref(props.years.at(-1)!);
const regionId = ref(0);
const search = ref("");
const chosen = ref<number>();

const all = computed(() => municipalYear(props.rows, year.value));
const inRegion = computed(() => all.value.filter((row) => !regionId.value || row.region === regionId.value));
const shown = computed(() => inRegion.value.filter((row) => plain(row.name).includes(plain(search.value))));
/* Al cambiar de región o buscar, el elegido sigue visible: si ya no está en la lista, pasa a ser el primero. */
const municipality = computed(() => shown.value.find((row) => row.id === chosen.value) ?? shown.value[0] ?? all.value.find((row) => row.id === chosen.value) ?? all.value[0]!);
const selected = computed({ get: () => municipality.value.id, set: (id) => { chosen.value = id; } });
const names = computed(() => (shown.value.length ? shown.value : all.value).toSorted((a, b) => a.name.localeCompare(b.name, "es-BO")));

const place = computed(() => props.regions.find((item) => item.id === regionId.value)?.name);
const bars = computed(() => inRegion.value.filter((row) => row.urban.count > 0).slice(0, TOP).map((row) => ({
  id: row.id, name: row.name, value: row.urban.share ?? 0, text: rate(row.urban.share),
  lines: [`Urbana: ${count(row.urban.count)} (${rate(row.urban.share)})`, `Rural: ${count(row.rural.count)} (${rate(row.rural.share)})`],
})));
const rate = (value?: number) => value === undefined ? "—" : share(value);
const areas = (row: { urban: MatrixCell; rural: MatrixCell }) => [row.urban, row.rural];
const field = useId();
const box = "mt-1.5 min-h-11 w-full rounded-button border border-brand-navy bg-white px-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-copper";
</script>

<template>
  <SitdTheme title="Urbanización y ruralidad municipal">
    <template #icons><slot /></template>
    <template #figures>
      <SitdTerritorySelect v-model="selected" label="Municipio" :rows="names" />
      <SitdAreaRing :name="`${municipality.name}, ${year}`" :urban="municipality.urban.count" :rural="municipality.rural.count" :source="`Fuente: INE, Censo ${year}.`" />
    </template>

    <SitdPopulationMatrix :title="`Población urbana y rural, ${municipality.name}`" :rows="municipality.matrix" :source="source" />

    <div>
      <div class="grid gap-4 border-t border-border-soft pt-6 sm:grid-cols-3">
        <p><label :for="`${field}-censo`" class="block text-sm font-semibold text-body">Censo</label>
          <select :id="`${field}-censo`" v-model="year" :class="box"><option v-for="item in years" :key="item" :value="item">{{ item }}</option></select></p>
        <p><label :for="`${field}-region`" class="block text-sm font-semibold text-body">Región</label>
          <select :id="`${field}-region`" v-model="regionId" :class="box"><option :value="0">Todas</option><option v-for="item in regions" :key="item.id" :value="item.id">{{ item.name }}</option></select></p>
        <p><label :for="`${field}-buscar`" class="block text-sm font-semibold text-body">Buscar municipio</label>
          <input :id="`${field}-buscar`" v-model="search" type="search" autocomplete="off" :class="box"></p>
      </div>

      <h4 class="mt-8 text-balance text-[18.5px] font-semibold leading-snug">Municipios más urbanos{{ place ? `, región ${place}` : "" }}, {{ year }} (% de población urbana)</h4>
      <template v-if="bars.length">
        <p class="mt-1.5 text-[15px] text-body">Elija una barra para ver el municipio.</p>
        <SitdRankBars v-model="selected" class="mt-2" title="Población urbana" :rows="bars" :max="100" :description="`Barras con los municipios de mayor población urbana en el Censo ${year}. Los valores de todos están en la tabla que sigue.`" />
      </template>
      <p v-else class="mt-2 text-body">Ningún municipio de esta región tenía población urbana en {{ year }}.</p>
      <p class="mt-4 max-w-[70ch] text-[15.5px] leading-relaxed text-body">{{ municipalNote(inRegion) }}</p>
      <p class="mt-1.5 text-sm text-body">Fuente: INE, Censo {{ year }}.</p>
    </div>

    <div>
      <h4 class="text-balance text-[18.5px] font-semibold leading-snug">Todos los municipios, {{ year }}</h4>
      <p class="mt-1.5 text-[15px] text-body" role="status">{{ shown.length === 1 ? "1 municipio" : `${shown.length} municipios` }}</p>
      <div v-if="shown.length" class="mt-3 max-h-[460px] overflow-y-auto border-b border-border-soft focus-visible:outline-2 focus-visible:outline-brand-copper" tabindex="0" role="region" aria-label="Tabla de municipios">
        <table class="w-full table-fixed text-left tabular-nums">
          <thead class="sticky top-0 z-10 bg-white"><tr><th v-for="title in ['Municipio', 'Urbana', 'Rural']" :key="title" scope="col" class="border-b-2 border-brand-navy px-1 py-2 text-[15px] first:pl-0">{{ title }}</th></tr></thead>
          <tbody>
            <tr v-for="row in shown" :key="row.id" :class="['border-b border-border-soft align-top', row.id === municipality.id ? 'bg-surface-soft' : '']">
              <th scope="row" class="py-1 pr-1 text-[14px] sm:text-base"><button type="button" :class="['min-h-11 text-left underline-offset-4 hover:underline', row.id === municipality.id ? 'font-semibold' : 'font-normal']" :aria-pressed="row.id === municipality.id" @click="selected = row.id">{{ row.name }}</button></th>
              <td v-for="(cell, index) in areas(row)" :key="index" class="px-1 py-3 text-[13px] text-body sm:text-sm">
                <b class="block text-[15px] font-semibold text-brand-navy sm:text-base">{{ count(cell.count) }}</b>
                <span class="block">Tasa {{ rate(cell.rate) }}</span><span class="block">{{ rate(cell.share) }} del total</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="mt-2 text-body">Ningún municipio coincide con la búsqueda.</p>
      <p class="mt-3 max-w-[80ch] text-sm leading-relaxed text-body">La tasa lleva «—» en el primer censo y cuando el área no tenía habitantes en uno de los dos censos comparados.</p>
      <p class="mt-1.5 text-sm text-body">Fuente: INE, Censo {{ year }}.</p>
    </div>
  </SitdTheme>
</template>
