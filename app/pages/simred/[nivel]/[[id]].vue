<script setup lang="ts">
import surface from "~/data/municipalSurface.json";
import type { SimredCatalog } from "~/types/simred";
import { LEVELS, levelOf, territoryFacts, type TerritoryKind } from "~/utils/territoryStats";

definePageMeta({
  layout: "observatorio",
  // Una sola página por nivel para la lista y el territorio abierto: el mapa no se desmonta y puede acercarse.
  key: (route) => `sitd-${String(route.params.nivel)}`,
  validate: (route) => ["regiones", "provincias", "municipios"].includes(String(route.params.nivel)) && /^\d*$/.test(String(route.params.id ?? "")),
  // Entre territorios, la sección se acomoda sola (SitdTerritories).
  scrollToTop: (_to, from) => !/^\/simred\/./.test(from.path),
});

const route = useRoute();
const level: TerritoryKind = levelOf(route.params.nivel) ?? "region";
const { topic, link } = useSitdLink();
const { data, status, refresh } = await useObservatoryCatalog();
const { data: population, status: populationStatus, refresh: reloadPopulation } = usePopulation();

const catalog = computed<SimredCatalog>(() => data.value ?? { regions: [], provinces: [], municipalities: [] });
const territories = computed(() => territoryFacts(level, catalog.value, population.value?.municipalities, surface));
const openId = computed(() => route.params.id ? Number(route.params.id) : undefined);
const territory = computed(() => territories.value.find((item) => item.id === openId.value));
const notFound = computed(() => status.value === "success" && openId.value !== undefined && !territory.value);
if (import.meta.server && notFound.value) setResponseStatus(useRequestEvent()!, 404);

const tabs = computed(() => ({ department: link("department"), region: link("region"), province: link("province"), municipality: link("municipality") }));

const KIND = { region: "Región ", province: "Provincia ", municipality: "Municipio de " };
const PLURAL = { region: "Regiones", province: "Provincias", municipality: "Municipios" };
useSeoMeta({
  title: () => (territory.value ? KIND[level] + territory.value.name : PLURAL[level]) + " · SITD",
  description: () => territory.value
    ? `Población y proyectos ${territory.value.of}, en el departamento de La Paz: censos 2001, 2012 y 2024.`
    : `Superficie y población: ${LEVELS[level].title.toLowerCase().replace("la paz", "La Paz")}.`,
});
</script>

<template>
  <div class="simred min-w-0 bg-white text-brand-navy [--sitd-header:73px]">
    <SitdHero>Qué obras se hacen en las {{ catalog.regions.length || 7 }} regiones, {{ catalog.provinces.length || 20 }} provincias y {{ catalog.municipalities.length || 87 }} municipios de La Paz, cuánto dinero se invierte y cómo avanzan.</SitdHero>
    <SitdLevels :level="level" :links="tabs" />
    <SitdTerritories v-if="status === 'success' && !notFound" :level="level" :territories="territories" :open-id="openId" :topic="topic" :population="population" :population-status="populationStatus" :link="link" @retry-population="reloadPopulation()" />
    <AppContainer v-else class="min-h-96 py-14">
      <template v-if="notFound">
        <h2 class="text-2xl font-semibold">Ese territorio no está en el catálogo</h2>
        <NuxtLink :to="link(level)" class="mt-4 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">{{ LEVELS[level].back }}</NuxtLink>
      </template>
      <SitdState v-else :ready="false" :status="status" what="la lista de territorios" @retry="refresh()" />
    </AppContainer>
  </div>
</template>
