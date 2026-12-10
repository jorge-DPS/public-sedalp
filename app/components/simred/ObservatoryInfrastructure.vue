<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import type { MapCatalog, MapGeometry, PublicMapLayer } from "~/types/maps";
import type { TerritoryContext } from "~/types/observatory";
import type { ObservatoryOverlay } from "~/types/observatoryMap";
import { mapCategories } from "~/utils/maps/presentation";

const props = defineProps<{ scope: TerritoryContext; projectsLink: RouteLocationRaw }>();
const emit = defineEmits<{ overlay: [value: ObservatoryOverlay | undefined] }>();
const { public: { apiBase } } = useRuntimeConfig();
const { data: catalog, status, refresh } = await useAsyncData("simred-capas-infraestructura", async (_app, { signal }) => {
  const layers: PublicMapLayer[] = [];
  let page = 1;
  let lastPage: number;
  do {
    const result = await $fetch<MapCatalog>("/public/map-layers", {
      baseURL: apiBase, query: { page, per_page: 50 }, headers: { Accept: "application/json" },
      signal, timeout: 15000, retry: 0,
    });
    layers.push(...result.data);
    lastPage = result.meta.last_page;
  } while (++page <= lastPage);
  return layers;
}, { lazy: true, deep: false });

const layers = computed(() => (catalog.value ?? []).filter((layer) =>
  layer.kind === "overlay" && (layer.category === "roads" || layer.category === "cableways")
  && (props.scope.level !== "region" || !layer.region || layer.region.id === props.scope.id),
));
const activeId = ref<number>();
const activeLayer = computed(() => layers.value.find(({ id }) => id === activeId.value));

const { data: selected, status: geometryStatus, refresh: refreshGeometry } = useAsyncData(
  () => "simred-infraestructura:" + (activeLayer.value?.id ?? "ninguna"),
  async (_app, { signal }) => {
    if (!activeLayer.value) return { layer: null, geometry: null };
    const layer = activeLayer.value;
    const geometry = await $fetch<MapGeometry>("/public/map-layers/" + layer.id + "/geojson", {
      baseURL: apiBase, headers: { Accept: "application/geo+json" }, signal, timeout: 30000, retry: 0,
    });
    if (geometry?.type !== "FeatureCollection" || !Array.isArray(geometry.features)) throw new Error("Cartografía inválida");
    return { layer, geometry };
  }, { lazy: true, deep: false },
);
const overlay = computed<ObservatoryOverlay | undefined>(() => {
  const entry = selected.value;
  if (geometryStatus.value !== "success" || !entry?.layer || entry.layer.id !== activeLayer.value?.id || !entry.geometry?.features.length) return;
  return { id: entry.layer.id, name: entry.layer.name, geometry: entry.geometry };
});

watch(overlay, (value) => emit("overlay", value), { immediate: true });
onBeforeUnmount(() => emit("overlay", undefined));
</script>

<template>
  <section class="min-w-0" aria-labelledby="simred-infra-layers">
    <h2 id="simred-infra-layers" class="text-lg font-bold">Capas de infraestructura</h2>
    <p class="mt-1 text-sm leading-relaxed text-body">Consulta las capas publicadas por SEDALP en el mapa principal. Su cobertura puede extenderse fuera del territorio seleccionado.</p>
    <p v-if="status === 'pending'" class="mt-3 text-sm text-body" role="status">Cargando las capas publicadas…</p>
    <div v-else-if="status === 'error'" class="my-3 text-sm">
      <p role="alert">No se pudo consultar el catálogo de capas.</p>
      <button type="button" class="min-h-10 font-semibold underline" @click="refresh()">Reintentar</button>
    </div>
    <p v-else-if="!layers.length" class="my-3 border-l-2 border-brand-copper bg-surface-soft p-3 text-sm text-body">No hay capas de infraestructura publicadas para esta consulta.</p>
    <div v-else class="my-4 min-w-0">
      <label for="simred-infra-layer" class="mb-1 block text-sm font-semibold">Capa cartográfica</label>
      <select id="simred-infra-layer" v-model="activeId" class="min-h-11 w-full max-w-full border border-border-soft bg-white px-2 text-sm">
        <option :value="undefined">Selecciona una capa</option>
        <option v-for="layer in layers" :key="layer.id" :value="layer.id">{{ layer.name }} · {{ mapCategories[layer.category] }}</option>
      </select>
    </div>
    <p v-if="activeLayer && geometryStatus === 'pending'" class="mt-2 text-sm" role="status">Cargando geometrías…</p>
    <div v-else-if="activeLayer && geometryStatus === 'error'" class="mt-2 text-sm">
      <p role="alert">No se pudo cargar la geometría.</p>
      <button type="button" class="min-h-10 underline" @click="refreshGeometry()">Reintentar geometría</button>
    </div>
    <p v-else-if="overlay && activeLayer" class="border-s-2 border-brand-copper px-3 py-2 text-sm text-body" role="status">
      {{ overlay.name }} está visible en el mapa. Alcance publicado: {{ activeLayer.region?.name ?? "sin región indicada" }}.
    </p>
    <p v-else-if="activeLayer && geometryStatus === 'success'" class="mt-2 text-sm text-body" role="status">
      Esta capa no contiene geometrías publicadas.
    </p>
    <section class="my-5 border-y border-border-soft py-3" aria-labelledby="simred-infra-projects">
      <h2 id="simred-infra-projects" class="text-base font-bold">Proyectos de infraestructura</h2>
      <p class="mt-1 text-sm text-body">En la cartera pública del territorio puedes filtrar por sector para consultar los proyectos publicados.</p>
      <NuxtLink :to="projectsLink" class="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-3">Consultar la cartera de proyectos</NuxtLink>
    </section>
  </section>
</template>
