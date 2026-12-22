<script setup lang="ts">
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { SimredTopic } from "~/data/simredTopics";
import type { SimredPanelData } from "~/composables/useSimredData";
import type { SimredCatalog, SimredContext } from "~/types/simred";
import { territoryColor } from "~/composables/usePublicTerritorialBoundaries";
import { observatoryBoundaryId, useObservatoryBoundaries, type ObservatoryBoundary, type ObservatoryBoundaryLevel } from "~/composables/useObservatoryBoundaries";
import { classColor, classesFor, greenScale, mmBs, noDataColor, regionShortName } from "~/utils/simredFormat";

const props = defineProps<{
  context: SimredContext;
  catalog: SimredCatalog;
  topic: SimredTopic;
  panel?: SimredPanelData;
  /** Color de relleno por región en el departamento (semáforo de avance). */
  fills?: Record<number, string>;
  /** Inversión por región o municipio (MM Bs en bolivianos) para pintar un tema en verdes. */
  costs?: Record<number, number>;
  /** Sin leyenda superpuesta: la página la muestra fuera del mapa. */
  bare?: boolean;
}>();
const emit = defineEmits<{ select: [id: number] }>();

const host = useTemplateRef<HTMLDivElement>("host");
const thematic = computed(() => props.costs !== undefined || (!props.fills && props.topic.sectors.length > 0));
const regionId = computed(() => props.context.level === "region" ? props.context.id : props.context.region?.id);

const levels = computed<ObservatoryBoundaryLevel[]>(() => {
  if (props.context.level === "department") return ["region"];
  return regionId.value ? ["region", "municipality"] : ["municipality"];
});
const { boundaries, loading, failed, retry } = useObservatoryBoundaries(levels);

/** Municipios que se dibujan: los de la región de referencia, o los del territorio si no hay región. */
const drawnMunicipalities = computed(() => {
  const ids = props.context.level === "department" ? [] : (props.context.regionMemberIds ?? props.context.memberIds);
  return new Set(props.context.level === "region" ? props.context.memberIds : ids);
});
const members = computed(() => new Set(props.context.memberIds));
const values = computed(() => props.costs
  ? new Map(Object.entries(props.costs).map(([id, cost]) => [Number(id), cost]))
  : new Map((props.panel?.children ?? []).map((row) => [row.id, row.cost])));
const classes = computed(() => classesFor([...values.value.values()]));
/** Con «costs»: cuatro tonos según la parte del máximo, para que se note la diferencia entre pocos territorios. */
const maxCost = computed(() => Math.max(0, ...values.value.values()));
function fillFor(id: number): string {
  const value = values.value.get(id) ?? 0;
  if (props.costs === undefined) return classColor(value, classes.value);
  if (!(value > 0) || !(maxCost.value > 0)) return noDataColor;
  return greenScale[Math.min(3, Math.floor((value / maxCost.value) * 4))] ?? greenScale[3];
}

const legend = computed(() => {
  const c = props.context;
  if (props.costs !== undefined) {
    const others = (c.regionMemberIds?.length ?? 1) - 1;
    if (c.level === "department") return { title: "Departamento de La Paz", items: [], hint: "Clic en una región para entrar." };
    if (c.level === "municipality") return { title: c.name, items: [], hint: c.region ? `Resaltado dentro de su región. Los otros ${others} municipios de ${c.region.name} quedan atenuados.` : undefined };
    return { title: c.name, items: [], hint: "Clic en un municipio para ver su ficha." };
  }
  if (thematic.value) {
    return {
      title: `${props.topic.label} · MM Bs por ${c.level === "department" ? "región" : "municipio"}`,
      items: [...classes.value.labels.map((label, index) => ({ label, color: greenScale[index] ?? noDataColor })), { label: "sin proyectos", color: noDataColor }],
      hint: c.level === "department" ? "Clic en una región para entrar." : c.level === "municipality" ? undefined : "Clic en un municipio para ver su ficha.",
    };
  }
  if (c.level === "department" && props.fills) {
    return { title: "Departamento de La Paz", items: [], hint: "Clic en una región para entrar." };
  }
  if (c.level === "department") return { title: "Departamento de La Paz", items: [], hint: "Cada color es una región. Clic en una región para entrar." };
  if (c.level === "region") return { title: c.name, items: [{ label: "Región", color: c.color }, { label: "Límite municipal", color: "#C9C4D2" }], hint: "Clic en un municipio para ver su ficha." };
  if (c.level === "province") return { title: c.title, items: [], hint: `Se resaltan los ${c.members.length} municipios de la provincia${c.region ? " dentro de su región" : ""}.` };
  const others = (c.regionMemberIds?.length ?? 1) - 1;
  return { title: c.name, items: [], hint: c.region ? `Resaltado dentro de su región. Los otros ${others} municipios de ${c.region.name} quedan atenuados.` : "Límite municipal." };
});

let map: L.Map | undefined;
let group: L.FeatureGroup | undefined;
let resize: ResizeObserver | undefined;
const empty = ref(false);

function tooltip(name: string, id: number): string {
  const value = values.value.get(id);
  if (!props.panel || value === undefined) return name;
  return `${name} · ${value > 0 ? mmBs(value) + " MM Bs" : "sin proyectos"}`;
}

function draw(): void {
  if (!map || !group) return;
  group.clearLayers();
  const c = props.context;
  const regionFeatures = boundaries.value.region ?? [];
  const municipalityFeatures = boundaries.value.municipality ?? [];
  const bounds = L.latLngBounds([]);

  function add(feature: ObservatoryBoundary, style: L.PathOptions, options: { id?: number; name?: string; fit?: boolean; click?: boolean; pane?: string } = {}): void {
    const layer = L.geoJSON(feature, { style, pane: options.pane ?? "simred-shapes", interactive: Boolean(options.click || options.name) });
    if (options.id !== undefined && options.name) layer.bindTooltip(tooltip(options.name, options.id), { sticky: true, direction: "top" });
    if (options.click && options.id !== undefined) {
      const id = options.id;
      layer.on("click", () => emit("select", id));
      layer.on("mouseover", () => layer.setStyle({ weight: (style.weight ?? 1) + 1.5, fillOpacity: Math.min(1, (style.fillOpacity ?? 0.5) + 0.15) }));
      layer.on("mouseout", () => layer.setStyle(style));
    }
    layer.addTo(group as L.FeatureGroup);
    if (options.fit) bounds.extend(layer.getBounds());
  }

  if (c.level === "department") {
    for (const feature of regionFeatures) {
      const id = observatoryBoundaryId(feature, "region");
      if (id === undefined) continue;
      const name = regionShortName(feature.properties.name);
      const fill = props.fills?.[id] ?? (thematic.value ? fillFor(id) : territoryColor(feature.properties.color ?? null));
      add(feature, { color: "#FFFFFF", weight: 1.4, fillColor: fill, fillOpacity: thematic.value ? 0.9 : props.fills ? 0.8 : 0.62, opacity: 1 }, { id, name, fit: true, click: true });
    }
  } else {
    const ownRegion = regionFeatures.find((feature) => observatoryBoundaryId(feature, "region") === regionId.value);
    const regionColor = territoryColor(ownRegion?.properties.color ?? c.color);
    for (const feature of municipalityFeatures) {
      const id = observatoryBoundaryId(feature, "municipality");
      if (id === undefined || !drawnMunicipalities.value.has(id)) continue;
      const inside = members.value.has(id);
      const name = feature.properties.name;
      let style: L.PathOptions;
      if (thematic.value) {
        const fill = fillFor(id);
        style = c.level === "municipality"
          ? { color: inside ? "#1D2532" : "#FFFFFF", weight: inside ? 2.6 : 1, fillColor: fill, fillOpacity: inside ? 0.95 : 0.45, opacity: 1 }
          : { color: "#FFFFFF", weight: 1, fillColor: inside ? fill : noDataColor, fillOpacity: inside ? 0.92 : 0.35, opacity: 1 };
      } else if (c.level === "region") {
        style = { color: "#FFFFFF", weight: 1.2, fillColor: regionColor, fillOpacity: 0.5, opacity: 0.95 };
      } else {
        style = inside
          ? { color: c.level === "municipality" ? "#1D2532" : regionColor, weight: c.level === "municipality" ? 2.6 : 1.4, fillColor: regionColor, fillOpacity: c.level === "municipality" ? 0.85 : 0.6, opacity: 1 }
          : { color: "#FFFFFF", weight: 1, fillColor: regionColor, fillOpacity: 0.16, opacity: 0.9 };
      }
      const focus = c.level === "region" ? inside : true;
      add(feature, style, { id, name, fit: focus, click: c.level !== "municipality" || id !== c.id });
    }
    if (ownRegion) {
      add(ownRegion, { color: regionColor, weight: 2.6, fill: false, opacity: 1, interactive: false }, { fit: c.level === "region", pane: "simred-outline" });
    }
  }

  empty.value = !loading.value && !failed.value && group.getLayers().length === 0;
  if (bounds.isValid()) {
    map.fitBounds(bounds, { padding: [24, 24], maxZoom: 12, animate: false });
  } else {
    map.setView([-15.6, -68.1], 6, { animate: false });
  }
}

function init(element: HTMLDivElement): void {
  if (map) return;
  map = L.map(element, { zoomControl: false, attributionControl: true, scrollWheelZoom: false, zoomSnap: 0.25 });
  L.control.zoom({ position: "topright", zoomInTitle: "Acercar", zoomOutTitle: "Alejar" }).addTo(map);
  map.createPane("simred-shapes").style.zIndex = "410";
  map.createPane("simred-outline").style.zIndex = "420";
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    className: "simred-tiles",
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  group = L.featureGroup().addTo(map);
  resize = new ResizeObserver(() => map?.invalidateSize());
  resize.observe(element);
  draw();
}

// El contenedor puede montarse después del componente (envoltorio de cliente de Nuxt).
watch(host, (element) => { if (element) init(element); }, { immediate: true, flush: "post" });

watch(() => [props.context.level, props.context.id, props.topic.id, props.panel, props.fills, props.costs, boundaries.value, loading.value], draw);

onBeforeUnmount(() => {
  resize?.disconnect();
  map?.remove();
  map = undefined;
});
</script>

<template>
  <div class="relative h-full w-full">
    <div ref="host" class="simred-map h-full w-full" role="region" :aria-label="'Mapa de ' + context.title" />
    <div v-if="!bare" class="pointer-events-none absolute bottom-5 left-5 z-[500] max-w-[calc(100%-2.5rem)] bg-white/85 px-3 py-2 text-[13px] text-[#3E444D] sm:max-w-[24rem]">
      <p class="font-semibold text-[#1D2532]">{{ legend.title }}</p>
      <ul v-if="legend.items.length" class="mt-1 flex flex-wrap gap-x-3 gap-y-1">
        <li v-for="item in legend.items" :key="item.label" class="flex items-center gap-1.5">
          <span class="inline-block size-3" :style="{ background: item.color }" aria-hidden="true" />{{ item.label }}
        </li>
      </ul>
      <p v-if="legend.hint" class="mt-0.5">{{ legend.hint }}</p>
    </div>
    <p v-if="loading" class="absolute left-4 top-4 z-[500] bg-white/90 px-3 py-1.5 text-[12.5px] text-body" role="status">Cargando límites…</p>
    <div v-else-if="failed" class="absolute left-4 top-4 z-[500] bg-white/95 px-3 py-2 text-[12.5px] text-body" role="alert">
      No se pudieron cargar los límites.
      <button type="button" class="ml-1 font-semibold underline" @click="retry()">Reintentar</button>
    </div>
    <p v-else-if="empty" class="absolute left-4 top-4 z-[500] max-w-[18rem] bg-white/95 px-3 py-2 text-[12.5px] text-body" role="status">Los límites de este territorio todavía no están publicados.</p>
  </div>
</template>

<style scoped>
.simred-map {
  background: #e9eaea;
}
.simred-map :deep(.simred-tiles) {
  filter: grayscale(1) contrast(0.9) brightness(1.08);
  opacity: 0.35;
}
.simred-map :deep(.leaflet-control-zoom) {
  border: 1px solid #cfccc0;
  border-radius: 0;
  box-shadow: none;
}
.simred-map :deep(.leaflet-control-zoom a) {
  border-radius: 0;
  color: #1d2532;
}
.simred-map :deep(.leaflet-interactive:focus) {
  outline: none;
}
</style>
