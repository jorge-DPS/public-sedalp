<script setup lang="ts">
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { territoryColor, type TerritoryFeature } from "~/composables/usePublicTerritorialBoundaries";

const { regions, municipalities, totals, failed, loading, load } = usePublicTerritorialBoundaries();
const host = useTemplateRef<HTMLDivElement>("host");
let bounds = L.latLngBounds([]);
const regionOutlines = new Map<number, L.Polygon[]>();
let map: L.Map | undefined;
let territories: L.FeatureGroup | undefined;
let observer: ResizeObserver | undefined;
let selected: L.Polygon | undefined;

function regionName(name: string): string {
  return name.toLocaleLowerCase("es-BO").replace(/(^|\s)\p{L}/gu, (letter) => letter.toLocaleUpperCase("es-BO"));
}

const legend = computed(() => [...new Map(regions.value.map(({ properties }) => [
  properties.region_id,
  {
    id: properties.region_id,
    name: regionName(properties.name.replace(/^región\s+/i, "")),
    color: territoryColor(properties.color),
  },
])).values()].sort((a, b) => a.name.localeCompare(b.name, "es-BO")));

const regionCount = computed(() => legend.value.length);
const municipalityCount = computed(() => new Set(municipalities.value.map(({ properties }) => properties.municipality_id)).size);
const hasTerritory = computed(() => regionCount.value > 0 || municipalityCount.value > 0);
const coverage = computed(() => {
  const regionTotal = totals.value.region;
  const municipalityTotal = totals.value.municipality;
  const regionsShown = regionTotal !== null && regionCount.value < regionTotal
    ? `${regionCount.value} de ${regionTotal} regiones`
    : `${regionCount.value} ${regionCount.value === 1 ? "región" : "regiones"}`;
  const municipalitiesShown = municipalityTotal !== null && municipalityCount.value < municipalityTotal
    ? `${municipalityCount.value} de ${municipalityTotal} municipios`
    : `${municipalityCount.value} ${municipalityCount.value === 1 ? "municipio" : "municipios"}`;
  return `${regionsShown} · ${municipalitiesShown} en el mapa`;
});

function fit(): void {
  if (!map || !bounds.isValid()) return;
  map.fitBounds(bounds, { padding: [24, 24], maxZoom: 12, animate: false });
}

function closeSelection(): void {
  if (!selected) return;
  selected.closeTooltip();
  if (selected.options.fill !== false) selected.setStyle({ fillOpacity: 0.66 });
  selected = undefined;
}

function inspect(layer: L.Polygon): void {
  closeSelection();
  selected = layer;
  if (layer.options.fill !== false) layer.setStyle({ fillOpacity: 0.9 });
  layer.openTooltip();
}

function bindTerritory(feature: Pick<TerritoryFeature, "properties">, layer: L.Polygon, regional: boolean): void {
  const { name, region_name } = feature.properties;
  const label = document.createElement("span");
  label.textContent = regional ? regionName(name) : name;
  if (!regional && region_name) {
    const region = document.createElement("small");
    region.textContent = regionName(region_name);
    label.append(region);
  }

  layer.bindTooltip(label, { direction: "top", opacity: 1 });
  if (regional) {
    layer.on("mouseover", () => layer.setStyle({ weight: 5 }));
    layer.on("mouseout", () => layer.setStyle({ weight: 3 }));
  } else {
    layer.on("mouseover", () => layer.setStyle({ fillOpacity: 0.9 }));
    layer.on("mouseout", () => {
      if (layer !== selected) layer.setStyle({ fillOpacity: 0.66 });
    });
    layer.on("click", () => inspect(layer));
  }
}

function configureMunicipalKeyboard(layers: L.Polygon[]): void {
  for (const [index, layer] of layers.entries()) {
    const element = layer.getElement();
    if (!(element instanceof SVGElement)) continue;
    const tooltip = layer.getTooltip()?.getContent();
    element.setAttribute("tabindex", index === 0 ? "0" : "-1");
    element.setAttribute("role", "button");
    element.setAttribute("aria-label", tooltip instanceof HTMLElement
      ? [...tooltip.childNodes].map((node) => node.textContent).join(", ")
      : "Consultar municipio");
    element.addEventListener("focus", () => {
      map?.panInside(layer.getBounds().getCenter(), { padding: [28, 28], animate: false });
      inspect(layer);
    });
    element.addEventListener("blur", closeSelection);
    element.addEventListener("keydown", (event) => {
      const steps: Record<string, number> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
      const step = steps[event.key];
      if (!step && event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      event.stopPropagation();
      if (!step) {
        inspect(layer);
        return;
      }
      const next = layers[(index + step + layers.length) % layers.length]?.getElement();
      if (!(next instanceof SVGElement)) return;
      element.setAttribute("tabindex", "-1");
      next.setAttribute("tabindex", "0");
      next.focus();
    });
  }
}

function highlightRegion(id: number, highlight: boolean): void {
  for (const outline of regionOutlines.get(id) ?? []) outline.setStyle({ weight: highlight ? 5 : 3 });
}

function showRegion(id: number): void {
  const layers = regionOutlines.get(id);
  const firstOutline = layers?.[0];
  if (!map || !layers || !firstOutline) return;
  const region = L.latLngBounds([]);
  for (const outline of layers) region.extend(outline.getBounds());
  if (!region.isValid()) return;
  map.fitBounds(region, { padding: [30, 30], maxZoom: 11, animate: false });
  inspect(firstOutline);
}

function render(): void {
  if (!map || !territories) return;
  closeSelection();
  territories.clearLayers();
  regionOutlines.clear();

  const regionalFills = L.geoJSON<TerritoryFeature["properties"]>(regions.value, {
    pane: "home-region-fill",
    interactive: false,
    style: (feature) => ({
      stroke: false, fillColor: territoryColor(feature?.properties.color ?? null), fillOpacity: 0.29,
    }),
  }).addTo(territories);
  const municipalPaths: L.Polygon[] = [];
  const municipalLayer = L.geoJSON<TerritoryFeature["properties"]>(municipalities.value, {
    pane: "home-municipalities",
    style: (feature) => ({
      color: "#353a42", weight: 0.75, opacity: 0.78,
      fillColor: territoryColor(feature?.properties.color ?? null), fillOpacity: 0.66,
      className: "home-municipality",
    }),
    onEachFeature: (feature, layer) => {
      if (!(layer instanceof L.Polygon)) return;
      municipalPaths.push(layer);
      bindTerritory(feature, layer, false);
    },
  }).addTo(territories);
  L.geoJSON<TerritoryFeature["properties"]>(regions.value, {
    pane: "home-region-outlines",
    style: (feature) => ({
      color: territoryColor(feature?.properties.color ?? null), weight: 3, fill: false, className: "home-region-outline",
    }),
    onEachFeature: (feature, layer) => {
      if (!(layer instanceof L.Polygon)) return;
      const { region_id } = feature.properties;
      regionOutlines.set(region_id, [...(regionOutlines.get(region_id) ?? []), layer]);
      bindTerritory(feature, layer, true);
    },
  }).addTo(territories);

  bounds = L.latLngBounds([]).extend(regionalFills.getBounds()).extend(municipalLayer.getBounds());
  configureMunicipalKeyboard(municipalPaths);
  fit();
}

onMounted(() => {
  if (!host.value) return;
  map = L.map(host.value, {
    zoomControl: false, zoomAnimation: false, scrollWheelZoom: false, zoomSnap: 0.1, zoomDelta: 0.5,
  }).setView([-15.4, -68.1], 6);
  L.control.zoom({ position: "topright", zoomInTitle: "Acercar", zoomOutTitle: "Alejar" }).addTo(map);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  map.createPane("home-region-fill").style.zIndex = "405";
  map.createPane("home-municipalities").style.zIndex = "410";
  map.createPane("home-region-outlines").style.zIndex = "420";
  territories = L.featureGroup().addTo(map);
  observer = new ResizeObserver(() => {
    map?.invalidateSize({ pan: false });
    fit();
  });
  observer.observe(host.value);
  render();
});

watch([regions, municipalities], render, { flush: "post" });
onBeforeUnmount(() => {
  observer?.disconnect();
  map?.remove();
});
</script>

<template>
  <figure class="min-w-0" @keydown.esc="closeSelection">
    <div class="relative isolate border border-border-soft bg-brand-cream">
      <div
        ref="host"
        class="home-map h-[clamp(20rem,49vw,29rem)] w-full"
        role="region"
        aria-label="Mapa de regiones y municipios de La Paz"
      />
      <button
        v-if="hasTerritory"
        type="button"
        class="absolute top-2.5 left-2.5 z-[500] min-h-10 rounded-xs border border-brand-navy/25 bg-white px-3 text-xs font-semibold text-heading hover:bg-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy"
        @click="closeSelection(); fit()"
      >
        Ver todo
      </button>
      <div v-if="!hasTerritory" class="absolute inset-0 z-[600] grid place-content-center bg-brand-cream p-4 text-center text-sm text-body" role="status">
        <p>{{ loading ? "Cargando delimitaciones de La Paz…" : failed ? "No se pudo consultar la cartografía." : "Todavía no hay delimitaciones publicadas." }}</p>
        <button v-if="!loading && failed" type="button" class="mx-auto mt-2 min-h-10 px-3 font-semibold text-heading underline" @click="load">
          Reintentar
        </button>
      </div>
    </div>

    <figcaption v-if="hasTerritory" class="pt-3">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-xs">
        <span class="font-semibold text-heading">Delimitaciones de La Paz</span>
        <span class="text-body">{{ coverage }}</span>
      </div>
      <p v-if="failed || loading" role="status" class="mt-2 text-xs text-body">
        {{ loading ? "Actualizando delimitaciones…" : "No se pudo cargar parte de la cartografía." }}
        <button v-if="!loading" type="button" class="min-h-9 px-2 font-semibold text-heading underline" @click="load">Reintentar</button>
      </p>
      <ul v-if="legend.length" class="mt-3 flex flex-wrap gap-x-3 border-t border-border-soft pt-1" aria-label="Leyenda regional">
        <li v-for="region in legend" :key="region.id">
          <button
            type="button"
            class="flex min-h-10 items-center gap-1.5 px-1 text-left text-xs text-body hover:text-heading hover:underline focus-visible:outline-2 focus-visible:outline-brand-navy"
            :aria-label="'Localizar región ' + region.name"
            @pointerenter="highlightRegion(region.id, true)"
            @pointerleave="highlightRegion(region.id, false)"
            @focus="highlightRegion(region.id, true)"
            @blur="highlightRegion(region.id, false)"
            @click="showRegion(region.id)"
          >
            <span class="size-2.5 shrink-0 border border-black/20" :style="{ backgroundColor: region.color }" aria-hidden="true" />
            {{ region.name }}
          </button>
        </li>
      </ul>
    </figcaption>
  </figure>
</template>

<style scoped>
.home-map {
  background: var(--color-brand-cream);
  font-family: inherit;
}

.home-map :deep(.leaflet-tile-pane) {
  filter: grayscale(1);
  opacity: 0.44;
}

.home-map :deep(.leaflet-control-zoom a) {
  width: 38px;
  height: 38px;
  line-height: 38px;
}

.home-map :deep(.leaflet-tooltip) {
  font-size: 0.75rem;
}

.home-map :deep(.leaflet-tooltip small) {
  display: block;
  font-size: 0.7rem;
  color: var(--color-body);
}

.home-map :deep(.home-region-outline) {
  pointer-events: visibleStroke;
}

.home-map :deep(.home-municipality:focus-visible) {
  stroke: var(--color-brand-navy);
  stroke-width: 3;
}
</style>
