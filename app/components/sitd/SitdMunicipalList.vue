<script setup lang="ts">
import { plain, share, type MunicipalYear } from "~/utils/populationStats";
import { count } from "~/utils/simredFormat";

/** Todos los municipios en un censo, con región y buscador. */
const props = defineProps<{ rows: MunicipalYear[]; regions: { id: number; name: string }[]; year: number }>();
const regionId = ref(0);
const search = ref("");
const shown = computed(() => props.rows.filter((row) => (!regionId.value || row.region === regionId.value) && plain(row.name).includes(plain(search.value))));
const rate = (value?: number) => value === undefined ? "—" : share(value);
const field = useId();
const box = "mt-1.5 min-h-11 w-full rounded-button border border-brand-navy bg-white px-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-copper";
</script>

<template>
  <div>
    <div class="grid max-w-[620px] gap-4 sm:grid-cols-2">
      <p v-if="regions.length"><label :for="`${field}-region`" class="block text-sm font-semibold text-body">Región</label>
        <select :id="`${field}-region`" v-model="regionId" :class="box"><option :value="0">Todas</option><option v-for="item in regions" :key="item.id" :value="item.id">{{ item.name }}</option></select></p>
      <p><label :for="`${field}-buscar`" class="block text-sm font-semibold text-body">Buscar municipio</label>
        <input :id="`${field}-buscar`" v-model="search" type="search" autocomplete="off" :class="box"></p>
    </div>
    <p class="mt-5 text-[15px] text-body" role="status">{{ shown.length === 1 ? "1 municipio" : `${shown.length} municipios` }}, censo {{ year }}</p>
    <div v-if="shown.length" class="mt-3 max-h-[460px] overflow-y-auto border-b border-border-soft focus-visible:outline-2 focus-visible:outline-brand-copper" tabindex="0" role="region" aria-label="Tabla de municipios">
      <table class="w-full table-fixed text-left tabular-nums">
        <thead class="sticky top-0 z-10 bg-white"><tr><th v-for="title in ['Municipio', 'Urbana', 'Rural']" :key="title" scope="col" class="border-b-2 border-brand-navy px-1 py-2 text-[15px] first:pl-0">{{ title }}</th></tr></thead>
        <tbody>
          <tr v-for="row in shown" :key="row.id" class="border-b border-border-soft align-top">
            <th scope="row" class="py-3 pr-1 text-[14px] font-medium sm:text-base">{{ row.name }}</th>
            <td v-for="(cell, index) in [row.urban, row.rural]" :key="index" class="px-1 py-3 text-[13px] text-body sm:text-sm">
              <b class="block text-[15px] font-semibold text-brand-navy sm:text-base">{{ count(cell.count) }}</b>
              <span class="block">{{ rate(cell.share) }} del total</span><span class="block">Tasa {{ rate(cell.rate) }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="mt-2 text-body">Ningún municipio coincide con la búsqueda.</p>
    <p class="mt-3 max-w-[80ch] text-sm leading-relaxed text-body">La tasa lleva «—» en el primer censo y cuando el área no tenía habitantes en uno de los dos censos comparados.</p>
  </div>
</template>
