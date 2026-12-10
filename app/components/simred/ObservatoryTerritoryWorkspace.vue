<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { observatoryBoundaryId, useObservatoryBoundaryCache } from "~/composables/useObservatoryBoundaries";
import { demonstrationMunicipality, sampleYear, summarizeDemonstrationPopulation } from "~/data/simred/demonstration";
import { isIndicatorTopic, observatoryTopicColors, observatoryTopics, primaryObservatoryTopics, type ObservatoryTopic } from "~/data/simredTopics";
import type { MappedTerritoryLevel, Municipality, ObservatoryCatalog, Territory, TerritoryContext, TerritoryLevel } from "~/types/observatory";
import type { ObservatoryOverlay, ObservatoryThematicLayer } from "~/types/observatoryMap";
import { observatoryAreaKm2 } from "~/utils/observatoryArea";

const props = defineProps<{
  scope: TerritoryContext;
  topic: (typeof observatoryTopics)[number];
  record?: Territory;
  municipality?: Municipality;
  municipalities: Municipality[];
  directory: Municipality[];
  catalog: ObservatoryCatalog;
  perspective: MappedTerritoryLevel;
  origin?: { name: string; to: RouteLocationRaw };
  demoEnabled: boolean;
  topicLink: (id: ObservatoryTopic) => RouteLocationRaw;
  territoryLink: (level: TerritoryLevel, id?: number | null, preserveOrigin?: boolean, topic?: ObservatoryTopic) => RouteLocationRaw;
}>();

const emit = defineEmits<{ municipality: [id: number]; select: [id: number]; perspective: [level: MappedTerritoryLevel] }>();
const boundaryCache = useObservatoryBoundaryCache();
const department = computed(() => props.scope.level === "department");
const municipalityIds = computed(() => props.municipalities.map(({ id }) => id));
const mapLevel = computed(() => department.value ? props.perspective : "municipality");
const mapHosts = computed(() => mapLevel.value === "region" ? props.catalog.regions.map(({ id }) => id)
  : mapLevel.value === "province" ? props.catalog.provinces.map(({ id }) => id) : municipalityIds.value);
const mapHighlight = ref<number>();
const directoryHighlight = ref<number>();
watch([() => props.scope.level, () => props.scope.id, mapLevel], () => {
  mapHighlight.value = undefined;
  directoryHighlight.value = undefined;
});
const primaryIds: readonly ObservatoryTopic[] = primaryObservatoryTopics;
const primaryTopics = primaryIds.flatMap((id) => observatoryTopics.filter((item) => item.id === id));
const secondaryTopics = observatoryTopics.filter(({ id }) => !primaryIds.includes(id));
const activeSecondary = computed(() => secondaryTopics.some(({ id }) => id === props.topic.id));
const moreTopics = useTemplateRef<HTMLDetailsElement>("moreTopics");
function closeMoreTopics(restoreFocus = false): void {
  if (!moreTopics.value) return;
  moreTopics.value.open = false;
  if (restoreFocus) moreTopics.value.querySelector("summary")?.focus();
}
function projectLink(level: TerritoryLevel, id?: number | null) {
  return props.territoryLink(level, id, true, "proyectos");
}
const scopeKey = computed(() => props.scope.level + ":" + props.scope.id);
const levelLabel = computed(() => ({ department: "Departamento", region: "Región", province: "Provincia", municipality: "Municipio" })[props.scope.level]);
const scopeCode = computed(() => props.municipality?.official_code ?? props.record?.code);
const areaFormatter = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 1 });
const countFormatter = new Intl.NumberFormat("es-BO");
const areaKm2 = computed(() => {
  const { id, level } = props.scope;
  if (level === "department" || id === null) return null;
  const matches = boundaryCache.value[level]?.filter((feature) => observatoryBoundaryId(feature, level) === id);
  return matches?.length === 1 && matches[0] ? observatoryAreaKm2(matches[0].geometry) : null;
});
const population = computed(() => props.demoEnabled ? summarizeDemonstrationPopulation(municipalityIds.value) : null);
const density = computed(() => population.value && areaKm2.value !== null ? population.value.population / areaKm2.value : null);

const mapMode = ref<"territory" | "population" | "density" | "children">("territory");
const showMapModes = computed(() => props.topic.id === "poblacion" && props.demoEnabled && props.scope.level !== "municipality" && mapLevel.value === "municipality");
const municipalDensity = computed(() => {
  if (!showMapModes.value) return {};
  const ids = new Set(mapHosts.value);
  const areas = new Map<number, number | null>();
  for (const feature of boundaryCache.value.municipality ?? []) {
    const id = observatoryBoundaryId(feature, "municipality");
    if (id === undefined || !ids.has(id)) continue;
    areas.set(id, areas.has(id) ? null : observatoryAreaKm2(feature.geometry));
  }
  return Object.fromEntries([...areas].flatMap(([id, area]) =>
    area === null ? [] : [[id, demonstrationMunicipality(id).population / area]],
  ));
});
const thematic = computed<ObservatoryThematicLayer | undefined>(() => {
  if (!showMapModes.value || mapMode.value === "territory") return;
  if (mapMode.value === "density") {
    return { title: "Densidad poblacional", unit: "hab./km²", values: municipalDensity.value };
  }
  const children = mapMode.value === "children";
  return {
    title: children ? "Población de 0 a 14 años" : "Población total",
    unit: children ? "%" : "habitantes",
    values: Object.fromEntries(mapHosts.value.map((id) => {
      const profile = demonstrationMunicipality(id);
      return [id, children ? profile.under15 / profile.population * 100 : profile.population];
    })),
  };
});
const overlay = shallowRef<ObservatoryOverlay>();
watch([scopeKey, () => props.topic.id], () => { overlay.value = undefined; }, { flush: "sync" });
watch(municipalDensity, (values) => {
  if (mapMode.value === "density" && !Object.keys(values).length) mapMode.value = "territory";
});

const tabs = useTemplateRef<HTMLElement>("tabs");
const columns = useTemplateRef<HTMLDivElement>("columns");
const results = useTemplateRef<HTMLElement>("results");
const workspaceOffset = ref<number>();
const canScrollBack = ref(false);
const canScrollForward = ref(false);
let observer: ResizeObserver | undefined;

function measureWorkspace(): void {
  if (columns.value) workspaceOffset.value = Math.round(columns.value.getBoundingClientRect().top + window.scrollY);
}
function revealActiveTopic(): void {
  const nav = tabs.value;
  const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
  if (!nav) return;
  if (!current) {
    updateTabControls();
    return;
  }
  const frame = nav.getBoundingClientRect();
  const active = current.getBoundingClientRect();
  if (active.left < frame.left) nav.scrollLeft += active.left - frame.left;
  else if (active.right > frame.right) nav.scrollLeft += active.right - frame.right;
  updateTabControls();
}
function updateTabControls(): void {
  const nav = tabs.value;
  if (!nav) return;
  canScrollBack.value = nav.scrollLeft > 1;
  canScrollForward.value = nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1;
}
function scrollTopics(direction: -1 | 1): void {
  const nav = tabs.value;
  if (!nav) return;
  nav.scrollBy({ left: direction * Math.max(180, nav.clientWidth * 0.65), behavior: "instant" });
  updateTabControls();
}

onMounted(() => {
  measureWorkspace();
  revealActiveTopic();
  observer = new ResizeObserver(() => {
    measureWorkspace();
    revealActiveTopic();
  });
  if (tabs.value) observer.observe(tabs.value);
  window.addEventListener("resize", measureWorkspace, { passive: true });
});
onBeforeUnmount(() => {
  observer?.disconnect();
  window.removeEventListener("resize", measureWorkspace);
});
watch([scopeKey, () => props.topic.id], () => {
  measureWorkspace();
  revealActiveTopic();
  closeMoreTopics();
  const panel = results.value;
  if (!panel) return;
  panel.scrollTop = 0;
  if (window.matchMedia("(max-width: 1023px), (max-height: 719px)").matches && panel.getBoundingClientRect().top < 132) {
    panel.scrollIntoView({ block: "start", behavior: "instant" });
  }
}, { flush: "post" });
</script>

<template>
  <div ref="columns" class="atlas-grid grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-7" :style="{ '--workspace-offset': workspaceOffset === undefined ? undefined : workspaceOffset + 'px' }">
    <ObservatoryAtlasNavigation
      :scope="scope"
      :catalog="catalog"
      :perspective="perspective"
      :municipalities="directory"
      :origin="origin"
      :map-highlight="mapHighlight"
      :link-for="territoryLink"
      @perspective="emit('perspective', $event)"
      @highlight="directoryHighlight = $event"
    >
      <label v-if="showMapModes" class="mb-2 flex flex-wrap items-center gap-x-2 text-xs font-semibold">
        Capa del mapa
        <select v-model="mapMode" class="min-h-10 max-w-full border border-brand-navy/25 bg-white px-2 font-medium">
          <option value="territory">Delimitación territorial</option>
          <option value="population">Población total</option>
          <option value="density" :disabled="!Object.keys(municipalDensity).length">Densidad poblacional</option>
          <option value="children">Porcentaje de población infantil</option>
        </select>
      </label>
      <p v-else-if="department && topic.id === 'poblacion' && demoEnabled" class="mb-2 text-xs text-body">Selecciona Municipios para ver las capas de demostración de población.</p>
      <ClientOnly>
        <LazyObservatoryMap
          :scope="scope"
          :level="mapLevel"
          :visible-ids="mapHosts"
          :highlighted-id="directoryHighlight"
          :interactive="scope.level !== 'municipality'"
          :thematic="thematic"
          :overlay="topic.id === 'infraestructura' ? overlay : undefined"
          territorial-workspace
          @select="emit('select', $event)"
          @highlight="mapHighlight = $event"
        />
        <template #fallback>
          <p class="grid min-h-[17rem] place-items-center border border-border-soft bg-brand-cream p-4 text-center text-sm text-body" role="status">Cargando el mapa territorial…</p>
        </template>
      </ClientOnly>
    </ObservatoryAtlasNavigation>

      <section id="simred-topic-panel" ref="results" tabindex="0" aria-label="Información del territorio" class="territory-results @container min-w-0 scroll-mt-32 border-border-soft lg:border-l lg:pl-5">
        <header class="mb-4">
          <nav v-if="!department" aria-label="Ubicación territorial" class="mb-2 text-xs text-body">
            <ol class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <li><NuxtLink :to="territoryLink('department')" class="underline underline-offset-2">Departamento de La Paz</NuxtLink></li>
              <li v-if="origin"><span aria-hidden="true" class="mr-1">/</span> <NuxtLink :to="origin.to" class="underline underline-offset-2">{{ origin.name }}</NuxtLink></li>
              <li aria-current="page"><span aria-hidden="true" class="mr-1">/</span> {{ levelLabel }}</li>
            </ol>
          </nav>
          <h1 class="text-[clamp(1.6rem,3vw,2.15rem)] leading-tight font-bold text-heading">{{ department ? "Departamento de La Paz" : scope.name }}</h1>
          <p v-if="department" class="mt-2 max-w-2xl text-sm leading-relaxed text-body">Consulta el territorio, sus servicios y los proyectos públicos de La Paz.</p>
          <p v-else-if="topic.id !== 'territorio'" class="mt-2 max-w-2xl text-sm leading-relaxed text-body">{{ topic.description }}</p>
        </header>

        <section v-if="department" class="mb-4 border-y border-border-soft bg-surface-soft px-3 py-3" aria-label="Catálogo territorial">
          <dl class="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <div class="flex items-baseline gap-1.5"><dt class="order-2 text-body">regiones</dt><dd class="font-bold tabular-nums">{{ catalog.regions.length }}</dd></div>
            <div class="flex items-baseline gap-1.5"><dt class="order-2 text-body">provincias</dt><dd class="font-bold tabular-nums">{{ catalog.provinces.length }}</dd></div>
            <div class="flex items-baseline gap-1.5"><dt class="order-2 text-body">municipios</dt><dd class="font-bold tabular-nums">{{ catalog.municipalities.length }}</dd></div>
          </dl>
          <p class="mt-1 text-xs text-body">Fuente: catálogo de SEDALP. El mapa indica cuántos territorios tienen delimitación publicada.</p>
        </section>
        <section v-else class="mb-4 border border-border-soft" aria-labelledby="simred-technical-title">
          <div class="border-b border-border-soft bg-surface-soft px-4 py-2.5">
            <h2 id="simred-technical-title" class="text-base font-bold text-heading">Ficha técnica territorial</h2>
          </div>
          <dl class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-x-4 gap-y-2.5 px-4 py-3 text-sm">
            <div><dt class="text-xs text-body">Nivel territorial</dt><dd class="mt-0.5 font-semibold">{{ levelLabel }}</dd></div>
            <div v-if="scopeCode"><dt class="text-xs text-body">Código oficial</dt><dd class="mt-0.5 font-semibold">{{ scopeCode }}</dd></div>
            <template v-if="scope.level === 'municipality'">
              <div>
                <dt class="text-xs text-body">Región</dt>
                <dd class="mt-0.5 font-semibold"><NuxtLink v-if="municipality?.region" :to="territoryLink('region', municipality.region.id)" class="underline underline-offset-3">{{ municipality.region.name }}</NuxtLink><span v-else>No disponible</span></dd>
              </div>
              <div>
                <dt class="text-xs text-body">Provincia</dt>
                <dd class="mt-0.5 font-semibold"><NuxtLink v-if="municipality?.province" :to="territoryLink('province', municipality.province.id)" class="underline underline-offset-3">{{ municipality.province.name }}</NuxtLink><span v-else>No disponible</span></dd>
              </div>
            </template>
            <div v-else><dt class="text-xs text-body">Municipios del territorio</dt><dd class="mt-0.5 font-semibold tabular-nums">{{ countFormatter.format(municipalities.length) }}</dd></div>
            <div>
              <dt class="text-xs text-body">{{ areaKm2 !== null ? "Superficie aproximada" : "Superficie" }}</dt>
              <dd class="mt-0.5 font-semibold tabular-nums">{{ areaKm2 !== null ? areaFormatter.format(areaKm2) + ' km²' : 'No disponible' }}</dd>
            </div>
          </dl>
          <p class="px-4 pb-2.5 text-xs text-body">Fuente: catálogo y delimitaciones publicadas por SEDALP.<template v-if="areaKm2 !== null"> Superficie calculada a partir del límite publicado.</template></p>
          <div v-if="population" class="border-t border-border-soft px-4 py-2.5">
            <p class="text-xs font-bold text-brand-copper-dark">Datos de demostración — no oficiales · {{ sampleYear }}</p>
            <dl class="mt-1.5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <div><dt class="text-xs text-body">Población</dt><dd class="font-semibold tabular-nums">{{ countFormatter.format(population.population) }} habitantes</dd></div>
              <div v-if="density !== null"><dt class="text-xs text-body">Densidad ilustrativa</dt><dd class="font-semibold tabular-nums">{{ areaFormatter.format(density) }} hab./km²</dd></div>
            </dl>
          </div>
        </section>

        <div class="atlas-sectors sticky top-[73px] z-30 mb-4 flex min-w-0 border-y border-border-soft bg-white">
          <nav ref="tabs" aria-label="Sectores de SIMRED" class="flex min-w-0 flex-1 overflow-x-auto" @scroll.passive="updateTabControls">
            <NuxtLink
              v-for="item in primaryTopics"
              :key="item.id"
              :to="topicLink(item.id)"
              :aria-current="topic.id === item.id ? 'page' : undefined"
              no-prefetch
              class="flex min-h-11 shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-2 text-[0.8125rem] whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-navy"
              :class="topic.id === item.id ? 'border-brand-copper bg-surface-soft font-bold text-heading' : 'border-transparent font-medium text-body hover:bg-surface-soft hover:text-heading'"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" class="size-4 shrink-0" :style="{ color: observatoryTopicColors[item.id] }" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path :d="item.icon" /></svg>
              {{ item.id === "territorio" ? "Territorio" : item.id === "proyectos" ? "Inversión pública" : item.label }}
            </NuxtLink>
          </nav>
          <button
            v-if="canScrollBack || canScrollForward"
            type="button"
            class="grid min-h-11 w-9 shrink-0 place-items-center border-l border-border-soft bg-surface-soft text-heading"
            :aria-label="canScrollForward ? 'Ver más sectores principales' : 'Volver al inicio de los sectores'"
            @click="scrollTopics(canScrollForward ? 1 : -1)"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" class="size-4" :class="{ 'rotate-180': !canScrollForward }" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6" /></svg>
          </button>
          <details ref="moreTopics" class="relative shrink-0 border-l border-border-soft" @keydown.esc.stop="closeMoreTopics(true)">
            <summary class="flex min-h-11 cursor-pointer items-center gap-1 px-2 text-xs font-semibold focus-visible:-outline-offset-2 sm:px-3" :class="{ 'bg-brand-cream': activeSecondary }">
              Más sectores <span aria-hidden="true">⌄</span>
            </summary>
            <ul class="absolute top-full right-0 z-10 w-60 max-w-[82vw] divide-y divide-border-soft border border-border-soft bg-white">
              <li v-for="item in secondaryTopics" :key="item.id">
                <NuxtLink :to="topicLink(item.id)" :aria-current="topic.id === item.id ? 'page' : undefined" no-prefetch class="flex min-h-10 items-center gap-2 px-3 py-2 text-sm hover:bg-surface-soft focus-visible:-outline-offset-2" :class="{ 'bg-brand-cream font-bold': topic.id === item.id }" @click="closeMoreTopics(true)">
                  <svg aria-hidden="true" viewBox="0 0 24 24" class="size-4 shrink-0" :style="{ color: observatoryTopicColors[item.id] }" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path :d="item.icon" /></svg>
                  {{ item.label }}
                </NuxtLink>
              </li>
            </ul>
          </details>
        </div>

        <div :key="scopeKey + ':' + topic.id" class="min-w-0 pb-4">
          <LazyObservatoryProjects v-if="topic.id === 'proyectos' || (department && topic.id === 'territorio')" :scope="scope" :municipality="municipality" :territory-link="projectLink" />
          <ObservatoryTerritoryOverview
            v-else-if="topic.id === 'territorio'"
            :scope="scope"
            :municipalities="municipalities"
            :municipality-link="(id) => territoryLink('municipality', id, true)"
            :projects-link="topicLink('proyectos')"
            :budget-link="topicLink('presupuesto')"
            :population-link="topicLink('poblacion')"
            :government-link="topicLink('gobierno')"
          />
          <LazyObservatoryBudget v-else-if="topic.id === 'presupuesto'" :scope="scope" :municipalities="municipalities" />
          <LazyObservatoryMunicipalGovernment v-else-if="topic.id === 'gobierno'" :scope="scope" :budget-link="topicLink('presupuesto')" />
          <template v-else-if="isIndicatorTopic(topic.id)">
            <LazyObservatoryInfrastructure v-if="topic.id === 'infraestructura'" :scope="scope" :projects-link="topicLink('proyectos')" @overlay="overlay = $event" />
            <LazyObservatoryIndicators
              v-if="topic.id !== 'infraestructura' || demoEnabled"
              :topic="topic.id"
              :scope="scope"
              :municipalities="municipalities"
              :enabled="demoEnabled"
              :area-km2="areaKm2"
              @select="emit('municipality', $event)"
            />
          </template>
        </div>
      </section>
  </div>
</template>

<style scoped>
@media (min-width: 64rem) and (min-height: 45rem) {
  .atlas-sectors { top: 0; }
  .territory-results {
    max-block-size: max(24rem, calc(100dvh - var(--workspace-offset, 14rem) - 1rem));
    overflow-y: auto;
    overscroll-behavior-y: contain;
    scrollbar-gutter: stable;
  }
}
</style>
