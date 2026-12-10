<script setup lang="ts">
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { ObservatoryOverlay, ObservatoryThematicLayer } from "~/types/observatoryMap";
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
  territorialWorkspace?: boolean;
  thematic?: ObservatoryThematicLayer;
  overlay?: ObservatoryOverlay;
  thematicValues?: Readonly<Record<number, number>>;
}>(), { interactive: true });
const emit = defineEmits<{ select: [id: number]; highlight: [id: number | undefined] }>();

type Shape = { id: number; feature: ObservatoryBoundary; path: L.Polygon };
type ThematicBin = { upper: number; label: string; color: string };

const host = useTemplateRef<HTMLDivElement>("host");
const frame = useTemplateRef<HTMLDivElement>("frame");
const tileError = ref(false);
const fullscreenAvailable = ref(false);
const isFullscreen = ref(false);
const fullscreenError = ref(false);
const overlayFailed = ref(false);
const thematic = computed<ObservatoryThematicLayer | undefined>(() => props.thematic ?? (props.thematicValues ? {
  title: "Población de 0 a 14 años", unit: "%", values: props.thematicValues,
} : undefined));
const departmentOverview = computed(() => props.scope.level === "department" && !thematic.value);
const compactView = computed(() => departmentOverview.value || props.territorialWorkspace);
const fullscreenLabel = computed(() => isFullscreen.value ? "Salir de pantalla completa" : "Pantalla completa");
const controlHint = ref<string>();
const mapControls = computed(() => {
  const controls = [{ id: "reset", label: "Restablecer mapa", icon: "M3 12a9 9 0 1 1 2.6 6.4M3 6v6h6" }];
  if (fullscreenAvailable.value) {
    controls.push({
      id: "fullscreen",
      label: fullscreenLabel.value,
      icon: isFullscreen.value
        ? "M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3m8 0v-3a2 2 0 0 1 2-2h3"
        : "M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3",
    });
  }
  return controls;
});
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

const legacyThematicBins = [
  { upper: 25, label: "Menos de 25 %", color: "#acc8cc" },
  { upper: 30, label: "De 25 % a menos de 30 %", color: "#538a96" },
  { upper: Infinity, label: "30 % o más", color: "#23515e" },
] as const;
const thematicMissing = { label: "Sin datos", color: "#c9c9c3" };
const number = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 1 });

function formatThematicValue(value: number, unit: string): string {
  return unit ? number.format(value) + " " + unit : number.format(value);
}

function thematicValue(id: number): number | undefined {
  const value = thematic.value?.values[id];
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return props.thematic ? Math.round(value * 10) / 10 : value;
}

const thematicBins = computed<readonly ThematicBin[]>(() => {
  const layer = props.thematic;
  if (!layer) return legacyThematicBins;
  const values = [...visibleIds.value].map(thematicValue).filter((value) => value !== undefined);
  if (!values.length) return [];
  const low = Math.min(...values);
  const high = Math.max(...values);
  if (low === high) {
    return [{ upper: Infinity, label: formatThematicValue(low, layer.unit), color: "#538a96" }];
  }

  const intervals = [1, 2].map((i) => Math.round((low + (high - low) * i / 3) * 10) / 10);
  const cuts = [...new Set(intervals)].filter((value) => value > low && value <= high);
  const first = cuts[0] ?? high;
  const second = cuts[1];
  const firstLabel = formatThematicValue(first, layer.unit);
  if (second === undefined) {
    return [
      { upper: first, label: "Menos de " + firstLabel, color: "#acc8cc" },
      { upper: Infinity, label: firstLabel + " o más", color: "#23515e" },
    ];
  }
  const secondLabel = formatThematicValue(second, layer.unit);
  return [
    { upper: first, label: "Menos de " + firstLabel, color: "#acc8cc" },
    { upper: second, label: "De " + firstLabel + " a menos de " + secondLabel, color: "#538a96" },
    { upper: Infinity, label: secondLabel + " o más", color: "#23515e" },
  ];
});
const thematicLegend = computed(() => [...thematicBins.value, thematicMissing]);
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
let map: L.Map | undefined;
let layerGroup: L.FeatureGroup | undefined;
let contextGroup: L.GeoJSON | undefined;
let overlayGroup: L.GeoJSON | undefined;
let resize: ResizeObserver | undefined;
let drawnFeatures: ObservatoryBoundary[] | undefined;
let drawnContext: ObservatoryBoundary[] | undefined;
let drawnLevel: ObservatoryBoundaryLevel | undefined;
let viewport = L.latLngBounds([]);
let shapes: Shape[] = [];
let keyboardShapes: Shape[] = [];
let focusShape: Shape | undefined;
let hoveredShape: Shape | undefined;
let emittedHighlight: number | undefined;
let exploredManually = false;
let fitting = false;
let cameraKey = "";

function navigable(id: number): boolean {
  return props.interactive && props.scope.level !== "municipality" && visibleIds.value.has(id);
}

function paint(shape: Shape): void {
  const { id, feature, path } = shape;
  const active = visibleIds.value.has(id);
  const officialColor = territoryColor(feature.properties.color ?? null);
  const selected = props.scope.level === props.level && props.scope.id === id;
  const value = thematicValue(id);
  const thematicColor = value === undefined ? thematicMissing.color
    : thematicBins.value.find((bin) => value < bin.upper)?.color ?? thematicMissing.color;
  const width = props.level === "municipality" ? 1.1 : 1.85;
  const highlight = id === props.highlightedId || shape === focusShape || shape === hoveredShape;

  path.setStyle({
    color: active ? (props.level === "municipality" && !selected ? "#42474e" : officialColor) : "#737780",
    fillColor: thematic.value && active ? thematicColor : officialColor,
    fillOpacity: active ? (thematic.value ? 0.84 : highlight ? 0.7 : props.territorialWorkspace ? 0.38 : 0.48)
      : props.territorialWorkspace ? 0 : 0.06,
    weight: selected ? 3.4 : highlight && active ? 3 : width,
    opacity: active ? 0.94 : props.territorialWorkspace ? 0 : 0.18,
  });
  const element = path.getElement();
  if (element) element.classList.toggle("observatory-map-muted", !active);
}

function paintShapes(): void {
  for (const shape of shapes) paint(shape);
}

function syncHighlight(): void {
  const shape = hoveredShape ?? focusShape;
  const id = (departmentOverview.value || props.territorialWorkspace) && shape && navigable(shape.id) ? shape.id : undefined;
  if (id === emittedHighlight) return;
  emittedHighlight = id;
  emit("highlight", id);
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
  hoveredShape = undefined;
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
        const value = thematicValue(id);
        const parts = thematic.value && visibleIds.value.has(id)
          ? [name, value !== undefined ? formatThematicValue(value, thematic.value.unit) + " (demostración)" : "Sin datos"]
          : [name, province_name, region_name];
        label.textContent = parts.filter(Boolean).join(" · ");
        path.getTooltip()?.update();
      });
      path.on("mouseover", () => {
        if (!visibleIds.value.has(id)) return;
        const previous = hoveredShape;
        hoveredShape = shape;
        if (previous && previous !== shape) paint(previous);
        paint(shape);
        syncHighlight();
      });
      path.on("mouseout", () => {
        if (hoveredShape !== shape) return;
        hoveredShape = undefined;
        paint(shape);
        syncHighlight();
      });
      path.on("click", () => { if (navigable(id)) emit("select", id); });

      const element = path.getElement();
      if (!(element instanceof SVGElement)) continue;
      element.setAttribute("aria-label", feature.properties.name);
      element.addEventListener("keydown", (event) => moveFocus(event, shape));
      element.addEventListener("focus", () => {
        focusShape = shape;
        syncTabStops();
        paint(shape);
        syncHighlight();
        map?.panInside(path.getBounds().getCenter(), { padding: [30, 36], animate: false });
        path.openTooltip();
      });
      element.addEventListener("blur", () => {
        if (focusShape === shape) focusShape = undefined;
        path.closeTooltip();
        paint(shape);
        syncHighlight();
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

function fit(animate = false): void {
  if (!map) return;
  fitting = true;
  try {
    if (viewport.isValid()) {
      const options: L.FitBoundsOptions = {
        paddingTopLeft: departmentOverview.value ? [24, 38] : props.territorialWorkspace ? [22, 38] : [28, 60],
        paddingBottomRight: departmentOverview.value ? [24, 24] : props.territorialWorkspace ? [22, 24] : [28, 28],
        maxZoom: 13,
      };
      if (animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        map.flyToBounds(viewport, { ...options, duration: 0.25 });
      } else {
        map.fitBounds(viewport, { ...options, animate: false });
      }
    } else {
      map.setView([-15.6, -68.1], 7, { animate: false });
    }
  } finally {
    fitting = false;
  }
}

function resetMap(): void {
  exploredManually = false;
  fit();
}

function resizeMap(): void {
  if (!map) return;
  const preserveCamera = compactView.value && exploredManually;
  map.invalidateSize({ pan: preserveCamera });
  if (!preserveCamera) fit();
}

function syncMap(): void {
  if (!map) return;
  const nextCamera = [props.scope.level, props.scope.id, props.level].join("/");
  const cameraChanged = nextCamera !== cameraKey;
  if (cameraChanged) {
    cameraKey = nextCamera;
    exploredManually = false;
  }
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
  if (hoveredShape && !visibleIds.value.has(hoveredShape.id)) hoveredShape = undefined;
  syncHighlight();
  syncTabStops();
  const previousViewport = viewport;
  viewport = L.latLngBounds([]);
  for (const shape of shapes) {
    if (visibleIds.value.has(shape.id)) viewport.extend(shape.path.getBounds());
  }
  if (contextGroup) viewport.extend(contextGroup.getBounds());
  paintShapes();
  const previousWasValid = previousViewport.isValid();
  const currentIsValid = viewport.isValid();
  const changedBounds = previousWasValid !== currentIsValid
    || (previousWasValid && currentIsValid && !previousViewport.equals(viewport));
  if (!compactView.value || cameraChanged || (changedBounds && !exploredManually)) {
    fit(Boolean(props.territorialWorkspace && cameraChanged && previousWasValid));
  }
}

function syncOverlay(): void {
  overlayGroup?.remove();
  overlayGroup = undefined;
  overlayFailed.value = false;
  if (!map || !props.overlay) return;
  const style: L.PathOptions = {
    pane: "observatory-overlay", interactive: false,
    color: "#265d68", fillColor: "#91b4b7", weight: 2.3, opacity: 0.9, fillOpacity: 0.44,
  };
  try {
    overlayGroup = L.geoJSON(props.overlay.geometry, {
      pane: "observatory-overlay",
      interactive: false,
      style,
      pointToLayer: (_feature, point) => L.circleMarker(point, { ...style, radius: 4 }),
    }).addTo(map);
  } catch {
    overlayFailed.value = true;
  }
}

function syncFullscreen(): void {
  isFullscreen.value = document.fullscreenElement === frame.value;
  resizeMap();
}

function showControlHint(id: string, event: PointerEvent | FocusEvent): void {
  const trigger = event.currentTarget;
  if (event.type === "focus" && trigger instanceof HTMLElement && !trigger.matches(":focus-visible")) return;
  controlHint.value = id;
}

function hideControlHint(id: string): void {
  if (controlHint.value === id) controlHint.value = undefined;
}

function activateControl(id: string): void {
  controlHint.value = undefined;
  if (id === "reset") resetMap();
  else void toggleFullscreen();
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
  map.on("movestart zoomstart", () => {
    if (compactView.value && !fitting) exploredManually = true;
  });
  map.createPane("observatory-territories").style.zIndex = "410";
  const overlays = map.createPane("observatory-overlay");
  overlays.style.zIndex = "415";
  overlays.style.pointerEvents = "none";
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
  resize = new ResizeObserver(resizeMap);
  resize.observe(host.value);
  fullscreenAvailable.value = document.fullscreenEnabled;
  document.addEventListener("fullscreenchange", syncFullscreen);
  syncMap();
  syncOverlay();
});

watch([features, contextFeatures, visibleIds, () => props.level, () => props.scope.level, () => props.scope.id, () => props.interactive], syncMap, { flush: "post" });
watch([() => props.highlightedId, thematic], paintShapes, { flush: "post" });
watch(() => props.overlay, syncOverlay, { flush: "post" });
onBeforeUnmount(() => {
  resize?.disconnect();
  document.removeEventListener("fullscreenchange", syncFullscreen);
  map?.remove();
});
</script>

<template>
  <figure class="min-w-0">
    <div
      ref="frame"
      class="observatory-map-frame relative isolate border border-border-soft bg-brand-cream"
      :class="{ 'observatory-map-department': departmentOverview, 'observatory-map-workspace': territorialWorkspace }"
    >
      <div
        ref="host"
        class="observatory-map w-full"
        role="region"
        :aria-label="'Mapa de ' + scope.name"
      />
      <div v-if="hasBoundary && compactView" class="absolute top-2 left-2 z-[500] flex gap-1.5" @keydown.esc="controlHint = undefined">
        <div v-for="control in mapControls" :key="control.id" class="relative" @pointerleave="hideControlHint(control.id)">
          <button
            type="button"
            class="observatory-map-button grid size-10 place-items-center p-0"
            :aria-label="control.label"
            @pointerenter="showControlHint(control.id, $event)"
            @focus="showControlHint(control.id, $event)"
            @blur="hideControlHint(control.id)"
            @click="activateControl(control.id)"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path :d="control.icon" />
            </svg>
          </button>
          <span v-if="controlHint === control.id" aria-hidden="true" class="absolute top-full left-0 z-10 w-max border border-border-soft bg-white px-2 py-1 text-xs text-heading">{{ control.label }}</span>
        </div>
      </div>
      <div v-else-if="hasBoundary" class="absolute top-2 left-2 z-[500] flex max-w-[calc(100%-4rem)] flex-wrap gap-1.5">
        <button type="button" class="observatory-map-button" @click="resetMap">
          Restablecer mapa
        </button>
        <button v-if="fullscreenAvailable" type="button" class="observatory-map-button" @click="toggleFullscreen">
          {{ fullscreenLabel }}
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
      <div v-if="isFullscreen && thematic && hasBoundary" class="absolute bottom-11 left-3 z-[500] max-w-[calc(100%-1.5rem)] border border-border-soft bg-white p-3 text-xs text-heading">
        <p class="font-semibold">{{ thematic.title }} · Datos de demostración — no oficiales</p>
        <ul :aria-label="'Escala de ' + thematic.title" class="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
          <li v-for="entry in thematicLegend" :key="entry.label" class="flex items-center gap-1.5">
            <span aria-hidden="true" class="size-2.5 shrink-0 border border-brand-navy/25" :style="{ backgroundColor: entry.color }" />
            {{ entry.label }}
          </li>
        </ul>
      </div>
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
      <template v-if="thematic && hasBoundary">
        <p class="font-semibold text-heading">{{ thematic.title }} · Datos de demostración — no oficiales</p>
        <ul :aria-label="'Escala de ' + thematic.title" class="flex flex-wrap gap-x-4 gap-y-1">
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
      <p v-if="overlayFailed" role="status">No se pudo mostrar la capa publicada en el mapa.</p>
      <p v-else-if="overlay" class="flex items-baseline gap-1.5">
        <span aria-hidden="true" class="inline-block h-0.5 w-3 shrink-0 self-center bg-[#265d68]" />
        {{ overlay.name }} · capa publicada con su cobertura original
      </p>
    </figcaption>
  </figure>
</template>

<style scoped>
@reference "../../assets/css/main.css";

.observatory-map {
  @apply h-[21rem] sm:h-[clamp(25rem,55svh,39rem)];
  background: var(--color-brand-cream);
  font-family: inherit;
}

.observatory-map-department .observatory-map { @apply h-[24rem] sm:h-[clamp(30rem,62svh,41rem)]; }
.observatory-map-workspace .observatory-map { @apply h-[18rem] sm:h-[clamp(18rem,39svh,24rem)]; }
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
