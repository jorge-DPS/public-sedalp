<script setup lang="ts">
import type { ObservatoryBoundary } from "~/composables/useObservatoryBoundaries";
import type { SimredCatalog, SimredLink } from "~/types/simred";
import { silhouette, territoryPart } from "~/utils/departmentStats";
import { count } from "~/utils/simredFormat";

/** Franja de mapas: el departamento y sus tres divisiones. */
const props = defineProps<{ catalog: SimredCatalog; catalogStatus: string; boundaries: Partial<Record<"region" | "province" | "municipality", ObservatoryBoundary[]>>; failed: boolean; widest?: { name: string; share: number }; link: SimredLink }>();
defineEmits<{ retryCatalog: []; retryMaps: [] }>();

/** Superficie del departamento en km². Cifra referencial: la API no la publica y no sale de los límites (que miden algo menos). */
const DEPARTMENT_KM2 = 133_985;

const maps = {
  region: computed(() => silhouette(props.boundaries.region ?? [])),
  province: computed(() => silhouette(props.boundaries.province ?? [])),
  municipality: computed(() => silhouette(props.boundaries.municipality ?? [])),
};
const levels = computed(() => [
  { level: "region" as const, label: "regiones", total: props.catalog.regions.length, map: maps.region.value },
  { level: "province" as const, label: "provincias", total: props.catalog.provinces.length, map: maps.province.value },
  { level: "municipality" as const, label: "municipios", total: props.catalog.municipalities.length, map: maps.municipality.value },
]);
</script>

<template>
  <section class="bg-brand-navy text-simred-sky" aria-labelledby="sitd-territorio">
    <AppContainer class="grid items-center gap-x-12 gap-y-8 py-9 xl:grid-cols-[minmax(0,2fr)_minmax(0,5fr)]">
      <div>
        <h2 id="sitd-territorio" class="text-balance text-[28px] font-semibold leading-[1.2] text-white sm:text-[34px]">Un departamento de <span class="whitespace-nowrap">{{ count(DEPARTMENT_KM2) }} km²</span></h2>
        <p class="mt-3 min-h-7 text-lg">{{ widest ? `La región ${widest.name} ocupa ${territoryPart(widest.share)}.` : "" }}</p>
      </div>
      <div>
        <ul class="grid grid-cols-3 gap-3 lg:gap-8">
          <li v-for="item in levels" :key="item.level">
            <NuxtLink :to="link(item.level)" class="group flex gap-3 rounded-sm focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-simred-sand max-sm:flex-col sm:items-center sm:gap-4 lg:gap-5">
              <span class="block aspect-[454/1000] h-44 shrink-0 max-sm:mx-auto sm:h-[210px]">
                <svg v-if="item.map" :viewBox="`0 0 ${item.map.width} ${item.map.height}`" role="img" :aria-label="`Mapa de La Paz con los límites de sus ${item.label}.`" class="size-full">
                  <path :d="item.map.shapes.map((shape) => shape.path).join('')" class="fill-simred-sand stroke-brand-navy" stroke-width="1" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
                </svg>
                <span v-else-if="!failed" class="grid size-full place-items-center text-center text-sm">Cargando mapa…</span>
              </span>
              <span class="max-sm:text-center">
                <b class="block text-3xl font-semibold leading-none tabular-nums text-white sm:text-[44px]">{{ item.total ? count(item.total) : "" }}</b>
                <span class="mt-1.5 block text-sm sm:text-lg">{{ item.label }}</span>
                <span class="mt-2 block whitespace-nowrap text-[13px] font-semibold text-simred-sand underline-offset-4 group-hover:underline sm:mt-3 lg:text-base">Ver {{ item.label }}<span class="max-lg:hidden" aria-hidden="true"> →</span></span>
              </span>
            </NuxtLink>
          </li>
        </ul>
        <p v-if="failed || catalogStatus === 'error'" class="mt-4" role="alert">
          {{ failed ? "No se pudieron cargar todos los mapas." : "No se pudo consultar el catálogo territorial." }}
          <button type="button" class="ml-2 min-h-11 font-semibold text-white underline underline-offset-4" @click="failed ? $emit('retryMaps') : $emit('retryCatalog')">Reintentar</button>
        </p>
      </div>
    </AppContainer>
  </section>
</template>
