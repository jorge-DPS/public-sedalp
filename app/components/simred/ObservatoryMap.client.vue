<script setup lang="ts">
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { territoryColor } from "~/composables/usePublicTerritorialBoundaries";
import {
  observatoryBoundaryId,
  useObservatoryBoundaries,
  type ObservatoryBoundary,
  type ObservatoryBoundaryLevel,
} from "~/composables/useObservatoryBoundaries";

const props = withDefaults(defineProps<{
  level: ObservatoryBoundaryLevel;
  scope: { level: ObservatoryBoundaryLevel | "department"; id: number | null; name: string };
  visibleIds: number[];
  highlightedId?: number;
  interactive?: boolean;
  thematicValues?: Readonly<Record<number, number>>;
}>(), { interactive: true });
const emit = defineEmits<{ select: [id: number] }>();

type Shape = { id: number; feature: ObservatoryBoundary; path: L.Polygon };

const host = useTemplateRef<HTMLDivElement>("host");
const frame = useTemplateRef<HTMLDivElement>("frame");
const tileError = ref(false);
const fullscreenAvailable = ref(false);
const isFullscreen = ref(false);
const fullscreenError = ref(false);
const levels = computed<ObservatoryBoundaryLevel[]>(() => {
  const level = props.scope.level;
  return level === "department" || level === props.level ? [props.level] : [props.level, level];
});
const { boundaries, loading, failed, retry } = useObservatoryBoundaries(levels);
const emptyBoundaries: ObservatoryBoundary[] = [];
const features = computed(() => boundaries.value[props.level] ?? emptyBoundaries);
const contextFeatures = computed(() => {
  const { id, level } = props.scope;
  if (level === "department" || level === props.level || id === null) return emptyBoundaries;
  return boundaries.value[level]?.filter((feature) => observatoryBoundaryId(feature, level) === id) ?? emptyBoundaries;
});
const visibleIds = computed(() => new Set(props.visibleIds));
const shown = computed(() => new Set(features.value.flatMap((feature) => {
  const id = observatoryBoundaryId(feature, props.level);
  return id !== undefined && visibleIds.value.has(id) ? [id] : [];
})).size);
const hasBoundary = computed(() => shown.value > 0 || contextFeatures.value.length > 0);
const levelLabels = { region: "regiones", province: "provincias", municipality: "municipios" } as const;
const coverage = computed(() => shown.value + " de " + visibleIds.value.size + " " + levelLabels[props.level] + " con delimitación publicada.");
const missingOutline = computed(() => !loading.value && !failed.value && levels.value.length > 1 && !contextFeatures.value.length);

const thematicBins = [
  { upper: 25, label: "Menos de 25 %", color: "#acc8cc" },
  { upper: 30, label: "De 25 % a menos de 30 %", color: "#538a96" },
  { upper: Infinity, label: "30 % o más", color: "#23515e" },
] as const;
const thematicMissing = { label: "Sin datos", color: "#c9c9c3" };
const thematicLegend = [...thematicBins, thematicMissing];
const territoryLegend = computed(() => {
  const items = new Map<number, { name: string; color: string }>();
  for (const feature of features.value) {
    const { name, color } = feature.properties;
    const id = observatoryBoundaryId(feature, props.level);
    if (id !== undefined && visibleIds.value.has(id)) {
      items.set(id, { name, color: territoryColor(color ?? null) });
    }
  }
  return [...items.entries()].sort(([, a], [, b]) => a.name.localeCompare(b.name, "es-BO"));
});
const percentage = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 1 });

let map: L.Map | undefined;
let layerGroup: L.FeatureGroup | undefined;
let contextGroup: L.GeoJSON | undefined;
let resize: ResizeObserver | undefined;
let drawnFeatures: ObservatoryBoundary[] | undefined;
let drawnContext: ObservatoryBoundary[] | undefined;
let drawnLevel: ObservatoryBoundaryLevel | undefined;
let viewport = L.latLngBounds([]);
let shapes: Shape[] = [];
let keyboardShapes: Shape[] = [];
let focusShape: Shape | undefined;

function navigable(id: number): boolean {
  return props.interactive && props.scope.level !== "municipality" && visibleIds.value.has(id);
}

function paint(shape: Shape, emphasized = false): void {
  const { id, feature, path } = shape;
  const active = visibleIds.value.has(id);
  const officialColor = territoryColor(feature.properties.color ?? null);
  const selected = props.scope.level === props.level && props.scope.id === id;
  const value = props.thematicValues?.[id];
  const thematicColor = typeof value === "number" && Number.isFinite(value)
    ? thematicBins.find((bin) => value < bin.upper)?.color
    : thematicMissing.color;
  const width = props.level === "municipality" ? 1.1 : 1.85;
  const highlight = emphasized || id === props.highlightedId || shape === focusShape;

  path.setStyle({
    color: active ? (props.level === "municipality" && !selected ? "#42474e" : officialColor) : "#737780",
    fillColor: props.thematicValues && active ? thematicColor : officialColor,
    fillOpacity: active ? (props.thematicValues ? 0.84 : highlight ? 0.7 : 0.48) : 0.06,
    weight: selected ? 3.4 : highlight && active ? 3 : width,
    opacity: active ? 0.94 : 0.18,
  });
  const element = path.getElement();
  if (element) element.classList.toggle("observatory-map-muted", !active);
}

function paintShapes(): void {
  for (const shape of shapes) paint(shape);
}

function moveFocus(event: KeyboardEvent, shape: Shape): void {
  if (!navigable(shape.id)) return;
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    event.stopPropagation();
    emit("select", shape.id);
    return;
  }
  const steps: Record<string, number> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
  const step = steps[event.key];
  if (!step || !keyboardShapes.length) return;
  event.preventDefault();
  event.stopPropagation();
  const current = keyboardShapes.indexOf(shape);
  const next = keyboardShapes[(current + step + keyboardShapes.length) % keyboardShapes.length];
  const element = next?.path.getElement();
  if (element instanceof SVGElement) element.focus();
}

function drawFeatures(): void {
  if (!layerGroup) return;
  drawnFeatures = features.value;
  drawnLevel = props.level;
  layerGroup.clearLayers();
  shapes = [];
  focusShape = undefined;
  for (const feature of drawnFeatures) {
    const id = observatoryBoundaryId(feature, props.level);
    if (id === undefined) continue;
    const layer = L.geoJSON(feature, { pane: "observatory-territories", style: { className: "observatory-map-boundary" } }).addTo(layerGroup);
    for (const path of layer.getLayers()) {
      if (!(path instanceof L.Polygon)) continue;
      const shape = { id, feature, path };
      shapes.push(shape);
      const label = document.createElement("span");
      path.bindTooltip(label, { direction: "top", sticky: true });
      path.on("tooltipopen", () => {
        const { name, province_name, region_name } = feature.properties;
        const value = props.thematicValues?.[id];
        const parts = props.thematicValues && visibleIds.value.has(id)
          ? [name, typeof value === "number" ? percentage.format(value) + " % (demostración)" : "Sin datos"]
          : [name, province_name, region_name];
        label.textContent = parts.filter(Boolean).join(" · ");
        path.getTooltip()?.update();
      });
      path.on("mouseover", () => paint(shape, true));
      path.on("mouseout", () => paint(shape));
      path.on("click", () => { if (navigable(id)) emit("select", id); });

      const element = path.getElement();
      if (!(element instanceof SVGElement)) continue;
      element.setAttribute("aria-label", feature.properties.name);
      element.addEventListener("keydown", (event) => moveFocus(event, shape));
      element.addEventListener("focus", () => {
        focusShape = shape;
        syncTabStops();
        paint(shape, true);
        map?.panInside(path.getBounds().getCenter(), { padding: [30, 36], animate: false });
        path.openTooltip();
      });
      element.addEventListener("blur", () => {
        focusShape = undefined;
        path.closeTooltip();
        paint(shape);
      });
    }
  }
}

function syncTabStops(): void {
  const target = focusShape && keyboardShapes.includes(focusShape) ? focusShape : keyboardShapes[0];
  for (const shape of shapes) {
    const element = shape.path.getElement();
    if (!element) continue;
    if (navigable(shape.id)) element.setAttribute("role", "button");
    else element.removeAttribute("role");
    element.setAttribute("tabindex", shape === target ? "0" : "-1");
  }
}

function fit(): void {
  if (!map) return;
  if (viewport.isValid()) {
    map.fitBounds(viewport, { paddingTopLeft: [28, 60], paddingBottomRight: [28, 28], maxZoom: 13, animate: false });
  }
  else map.setView([-15.6, -68.1], 7, { animate: false });
}

function syncMap(): void {
  if (!map) return;
  if (drawnFeatures !== features.value || drawnLevel !== props.level) drawFeatures();
  if (drawnContext !== contextFeatures.value) {
    contextGroup?.remove();
    drawnContext = contextFeatures.value;
    contextGroup = L.geoJSON(drawnContext, {
      pane: "observatory-outline",
      interactive: false,
      style: (feature) => ({
        color: territoryColor(feature?.properties.color ?? null), weight: 4, fill: false, opacity: 0.95,
      }),
    }).addTo(map);
  }
  keyboardShapes = shapes.filter((shape) => navigable(shape.id))
    .sort((a, b) => a.feature.properties.name.localeCompare(b.feature.properties.name, "es-BO"));
  if (focusShape && !keyboardShapes.includes(focusShape)) focusShape = undefined;
  syncTabStops();
  viewport = L.latLngBounds([]);
  for (const shape of shapes) {
    if (visibleIds.value.has(shape.id)) viewport.extend(shape.path.getBounds());
  }
  if (contextGroup) viewport.extend(contextGroup.getBounds());
  paintShapes();
  fit();
}

function syncFullscreen(): void {
  isFullscreen.value = document.fullscreenElement === frame.value;
  map?.invalidateSize({ pan: false });
  fit();
}

async function toggleFullscreen(): Promise<void> {
  fullscreenError.value = false;
  try {
    if (isFullscreen.value) await document.exitFullscreen();
    else await frame.value?.requestFullscreen();
  } catch {
    fullscreenError.value = true;
  }
}

onMounted(() => {
  if (!host.value) return;
  map = L.map(host.value, {
    zoomControl: false, zoomAnimation: false, scrollWheelZoom: false, zoomSnap: 0.1, zoomDelta: 0.5,
  }).setView([-15.6, -68.1], 7);
  map.createPane("observatory-territories").style.zIndex = "410";
  const outlines = map.createPane("observatory-outline");
  outlines.style.zIndex = "420";
  outlines.style.pointerEvents = "none";
  layerGroup = L.featureGroup().addTo(map);
  L.control.zoom({ position: "topright", zoomInTitle: "Acercar", zoomOutTitle: "Alejar" }).addTo(map);
  L.control.scale({ imperial: false }).addTo(map);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).on("tileerror", () => { tileError.value = true; }).addTo(map);
  resize = new ResizeObserver(() => { map?.invalidateSize({ pan: false }); fit(); });
  resize.observe(host.value);
  fullscreenAvailable.value = document.fullscreenEnabled;
  document.addEventListener("fullscreenchange", syncFullscreen);
  syncMap();
});

watch([features, contextFeatures, visibleIds, () => props.level, () => props.scope.id, () => props.interactive], syncMap, { flush: "post" });
watch([() => props.highlightedId, () => props.thematicValues], paintShapes, { flush: "post" });
onBeforeUnmount(() => {
  resize?.disconnect();
  document.removeEventListener("fullscreenchange", syncFullscreen);
  map?.remove();
});
</script>

<template>
  <figure class="min-w-0">
    <div ref="frame" class="observatory-map-frame relative isolate border border-border-soft bg-brand-cream">
      <div
        ref="host"
        class="observatory-map h-[21rem] w-full sm:h-[clamp(25rem,55svh,39rem)]"
        role="region"
        :aria-label="'Mapa de ' + scope.name"
      />
      <div v-if="hasBoundary" class="absolute top-2 left-2 z-[500] flex max-w-[calc(100%-4rem)] flex-wrap gap-1.5">
        <button type="button" class="observatory-map-button" @click="fit">
          Restablecer mapa
        </button>
        <button v-if="fullscreenAvailable" type="button" class="observatory-map-button" @click="toggleFullscreen">
          {{ isFullscreen ? "Salir de pantalla completa" : "Pantalla completa" }}
        </button>
      </div>
      <div v-if="!hasBoundary" class="absolute inset-0 z-[550] grid place-content-center bg-brand-cream px-5 text-center text-sm text-body">
        <p role="status">
          {{ loading ? "Cargando delimitaciones…" : failed ? "No fue posible consultar la cartografía." : "Sin delimitaciones publicadas para esta selección." }}
        </p>
        <button v-if="!loading && failed" type="button" class="observatory-map-button mx-auto mt-3" @click="retry">
          Reintentar
        </button>
      </div>
      <p v-if="tileError && hasBoundary" role="status" class="pointer-events-none absolute right-2 bottom-6 z-[500] max-w-[85%] bg-white/95 px-2 py-1 text-xs text-body">
        Mapa base temporalmente incompleto. Las delimitaciones siguen disponibles.
      </p>
    </div>
    <figcaption class="space-y-2 pt-3 text-xs leading-relaxed text-body">
      <div class="flex flex-wrap justify-between gap-x-5 gap-y-1">
        <p v-if="!loading">{{ coverage }}</p>
        <p>Delimitaciones publicadas por SEDALP.</p>
      </div>
      <p v-if="fullscreenError" role="status">No se pudo abrir la pantalla completa.</p>
      <p v-if="missingOutline">El contorno de {{ scope.name }} aún no está publicado.</p>
      <div v-if="failed && hasBoundary" class="flex flex-wrap items-center gap-2">
        <p role="status">Parte de la cartografía no pudo consultarse.</p>
        <button type="button" class="observatory-map-button" @click="retry">
          Reintentar
        </button>
      </div>
      <template v-if="thematicValues && hasBoundary">
        <p class="font-semibold text-heading">Población de 0 a 14 años · datos de demostración — no oficiales</p>
        <ul aria-label="Escala del porcentaje de población de 0 a 14 años" class="flex flex-wrap gap-x-4 gap-y-1">
          <li v-for="entry in thematicLegend" :key="entry.label" class="flex items-center gap-1.5">
            <span aria-hidden="true" class="size-2.5 border border-brand-navy/25" :style="{ backgroundColor: entry.color }" />
            {{ entry.label }}
          </li>
        </ul>
      </template>
      <details v-else-if="territoryLegend.length" class="border-t border-border-soft">
        <summary class="w-fit cursor-pointer py-2 font-semibold text-heading">Leyenda territorial</summary>
        <ul class="grid max-h-36 grid-cols-2 gap-x-4 gap-y-1 overflow-auto py-1 sm:grid-cols-3 xl:grid-cols-4">
          <li v-for="[id, entry] in territoryLegend" :key="id" class="flex items-baseline gap-1.5">
            <span aria-hidden="true" class="inline-block size-2.5 shrink-0 border border-brand-navy/25" :style="{ backgroundColor: entry.color }" />
            {{ entry.name }}
          </li>
        </ul>
      </details>
    </figcaption>
  </figure>
</template>

<style scoped>
@reference "../../assets/css/main.css";

.observatory-map {
  background: var(--color-brand-cream);
  font-family: inherit;
}

.observatory-map-frame:fullscreen .observatory-map { height: 100%; }
.observatory-map :deep(.leaflet-tile-pane) { filter: grayscale(1); opacity: .52; }
.observatory-map :deep(.leaflet-control-zoom a) { width: 40px; height: 40px; line-height: 40px; }
.observatory-map :deep(.leaflet-bar) { border: 1px solid rgb(29 37 50 / 25%); border-radius: 3px; box-shadow: none; }
.observatory-map :deep(.leaflet-tooltip) { max-width: 15rem; white-space: normal; }
.observatory-map :deep(.observatory-map-muted) { pointer-events: none; }
.observatory-map :deep(.observatory-map-boundary:focus-visible) { stroke: var(--color-brand-navy); stroke-width: 3; }

.observatory-map-button {
  @apply min-h-10 rounded-xs border border-brand-navy/25 bg-white px-2.5 text-xs font-semibold text-heading hover:bg-brand-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-navy;
}
</style>
