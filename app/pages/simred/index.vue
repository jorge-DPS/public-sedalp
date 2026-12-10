<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { observatoryTopics, type ObservatoryTopic } from "~/data/simredTopics";
import type { MappedTerritoryLevel, Municipality, ObservatoryCatalog, TerritoryContext } from "~/types/observatory";

definePageMeta({
  layout: "observatorio",
  path: "/simred/:nivel(regiones|provincias|municipios)?/:id(\\d+)?",
  key: () => "observatorio-simred",
});

const levels = [
  { id: "region", slug: "regiones", catalog: "regions", label: "Regiones" },
  { id: "province", slug: "provincias", catalog: "provinces", label: "Provincias" },
  { id: "municipality", slug: "municipios", catalog: "municipalities", label: "Municipios" },
] as const;
const department: TerritoryContext = { level: "department", id: null, name: "La Paz" };
const emptyCatalog: ObservatoryCatalog = { regions: [], provinces: [], municipalities: [] };
const route = useRoute();
const { public: { apiBase, simredDemo } } = useRuntimeConfig();
const demoEnabled = computed(() => String(simredDemo) === "true");
const { data, status, refresh } = await useObservatoryCatalog();
const catalog = computed(() => data.value ?? emptyCatalog);
const activeLevel = computed(() => levels.find(({ slug }) => slug === route.params.nivel));
const record = computed(() => activeLevel.value
  ? catalog.value[activeLevel.value.catalog].find(({ id }) => id === Number(route.params.id))
  : undefined);
const scope = computed<TerritoryContext>(() => activeLevel.value && record.value
  ? { level: activeLevel.value.id, id: record.value.id, name: territoryName(record.value.name) }
  : department);
const isDepartment = computed(() => scope.value.level === "department");
const containerClass = computed(() => isDepartment.value
  ? "content-container"
  : "mx-auto max-w-[1920px] px-4 sm:px-6 lg:px-8");
const notFound = computed(() => status.value === "success"
  && ((route.params.nivel && !record.value) || (!activeLevel.value && route.params.id)));
if (import.meta.server && notFound.value) setResponseStatus(404);

const topic = computed(() => observatoryTopics.find(({ id }) => id === route.query.tema) ?? observatoryTopics[0]);
const perspective = computed<MappedTerritoryLevel>(() => scope.value.level === "department"
  ? levels.find(({ slug }) => route.query.vista === slug)?.id ?? "region"
  : "municipality");
const municipality = computed(() => scope.value.level === "municipality"
  ? catalog.value.municipalities.find(({ id }) => id === scope.value.id)
  : undefined);

const { data: municipalDetail } = useAsyncData(
  () => "simred-municipio:" + (municipality.value?.id ?? "ninguno"),
  async (_app, { signal }) => {
    if (!municipality.value) return { data: null };
    return await $fetch<{ data: Municipality }>("/public/municipalities/" + municipality.value.id, {
      baseURL: apiBase,
      headers: { Accept: "application/json" },
      signal, timeout: 10000, retry: 0,
    });
  }, { lazy: true, deep: false },
);
const municipalRecord = computed(() => municipalDetail.value?.data?.id === municipality.value?.id
  ? municipalDetail.value?.data ?? municipality.value
  : municipality.value);

const scopeMunicipalities = computed(() => {
  const { level, id } = scope.value;
  if (level === "department") return catalog.value.municipalities;
  return catalog.value.municipalities.filter((row) => level === "municipality" ? row.id === id
    : (level === "region" ? row.region_id : row.province_id) === id);
});

const overviewTitle = computed(() => isDepartment.value ? "Departamento de La Paz" : scope.value.name);
const title = computed(() => topic.value.id === "territorio" ? overviewTitle.value : topic.value.label);
useSeoMeta({ title: () => title.value + " · SIMRED", description: () => topic.value.description });

function territoryName(name: string): string {
  return name === name.toLocaleUpperCase("es-BO")
    ? name.toLocaleLowerCase("es-BO").replace(/(^|\s)\p{L}/gu, (letter) => letter.toLocaleUpperCase("es-BO"))
    : name;
}

function topicLink(id: ObservatoryTopic) {
  return {
    path: route.path,
    query: {
      ...(id !== "territorio" ? { tema: id } : {}),
      ...(route.query.vista ? { vista: route.query.vista } : {}),
      ...(route.query.origen ? { origen: route.query.origen } : {}),
    },
  };
}

function territoryPath(level: MappedTerritoryLevel, id: number): string {
  return "/simred/" + levels.find((entry) => entry.id === level)?.slug + "/" + id;
}

function territoryLink(level: MappedTerritoryLevel | "department", id: number | null = null, preserveOrigin = false, selectedTopic: ObservatoryTopic = topic.value.id): RouteLocationRaw {
  const targetMunicipality = preserveOrigin && level === "municipality"
    ? catalog.value.municipalities.find((item) => item.id === id)
    : undefined;
  const context = targetMunicipality && scope.value.level === "municipality" ? origin.value : scope.value;
  const parentLevel = context?.level;
  const parentId = context?.id;
  const parentMatches = targetMunicipality && parentId !== null
    && (parentLevel === "region" && targetMunicipality.region_id === parentId
      || parentLevel === "province" && targetMunicipality.province_id === parentId);
  return {
    path: level === "department" || id === null ? "/simred" : territoryPath(level, id),
    query: {
      ...(selectedTopic !== "territorio" ? { tema: selectedTopic } : {}),
      ...(route.query.vista ? { vista: route.query.vista } : {}),
      ...(parentMatches && parentId && (parentLevel === "region" || parentLevel === "province")
        ? { origen: territoryPath(parentLevel, parentId).slice("/simred/".length) } : {}),
    },
  };
}

const origin = computed(() => {
  if (scope.value.level !== "municipality" || typeof route.query.origen !== "string") return;
  const match = /^(regiones|provincias)\/([1-9]\d*)$/.exec(route.query.origen);
  if (!match) return;
  const isRegion = match[1] === "regiones";
  const id = Number(match[2]);
  const membership = isRegion ? municipality.value?.region_id : municipality.value?.province_id;
  const item = (isRegion ? catalog.value.regions : catalog.value.provinces).find((entry) => entry.id === id);
  const level = isRegion ? "region" : "province";
  if (id === membership && item) return { level, id, name: territoryName(item.name), to: territoryLink(level, id) };
});

const workspaceDirectory = computed(() => {
  if (scope.value.level !== "municipality") return scopeMunicipalities.value;
  const item = municipality.value;
  if (!item) return [];
  return catalog.value.municipalities.filter((entry) => entry.id !== item.id && (
    origin.value?.level === "province" || item.region_id === null
      ? entry.province_id !== null && entry.province_id === item.province_id
      : entry.region_id === item.region_id
  ));
});

function choosePerspective(level: MappedTerritoryLevel): void {
  if (level === perspective.value) return;
  void navigateTo({ path: route.path, query: { ...route.query, vista: levels.find((item) => item.id === level)?.slug } });
}

function selectTerritory(id: number): void {
  if (scope.value.level !== "municipality") void navigateTo(territoryLink(perspective.value, id, true));
}
</script>

<template>
  <div class="min-w-0 py-4 lg:py-5" :class="containerClass">
    <div v-if="status === 'error'" class="border-l-2 border-brand-copper bg-surface-soft p-4">
      <h1 class="text-2xl font-bold">Observatorio territorial</h1>
      <p class="mt-2 text-sm text-body" role="alert">No se pudo consultar el catálogo territorial.</p>
      <button type="button" class="mt-2 min-h-10 font-semibold underline" @click="refresh()">Reintentar</button>
    </div>
    <p v-else-if="status !== 'success'" class="border-l-2 border-brand-copper px-4 py-5 text-sm text-body" role="status">Cargando el catálogo territorial…</p>
    <div v-else-if="notFound" class="border-l-2 border-brand-copper p-4">
      <h1 class="text-2xl font-bold">Territorio no disponible</h1>
      <p class="mt-2 text-sm text-body">La selección no aparece en el catálogo público.</p>
      <NuxtLink to="/simred" class="mt-4 inline-block font-semibold underline">Explorar el departamento</NuxtLink>
    </div>
    <ObservatoryTerritoryWorkspace
      v-else
      :scope="scope"
      :topic="topic"
      :record="record"
      :municipality="municipalRecord"
      :municipalities="scopeMunicipalities"
      :directory="workspaceDirectory"
      :catalog="catalog"
      :perspective="perspective"
      :origin="origin"
      :demo-enabled="demoEnabled"
      :topic-link="topicLink"
      :territory-link="territoryLink"
      @perspective="choosePerspective"
      @select="selectTerritory"
      @municipality="(id) => navigateTo(territoryLink('municipality', id, true))"
    />
  </div>
</template>
