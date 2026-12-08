<script setup lang="ts">
import { isIndicatorTopic, observatoryTopics, type ObservatoryTopic } from "~/data/simredTopics";
import type { MappedTerritoryLevel, Municipality, ObservatoryCatalog, Territory, TerritoryContext } from "~/types/observatory";
import { normalizeMapSearch } from "~/utils/maps/presentation";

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
const ready = ref(false);
onMounted(() => { ready.value = true; });
const search = ref("");
const normalizedSearch = computed(() => normalizeMapSearch(search.value));
const choices = computed(() => levels.map((level) => ({
  ...level,
  items: catalog.value[level.catalog].filter(({ name }) => normalizeMapSearch(name).includes(normalizedSearch.value)),
})));

const activeLevel = computed(() => levels.find(({ slug }) => slug === route.params.nivel));
const record = computed(() => activeLevel.value
  ? catalog.value[activeLevel.value.catalog].find(({ id }) => id === Number(route.params.id))
  : undefined);
const scope = computed<TerritoryContext>(() => activeLevel.value && record.value
  ? { level: activeLevel.value.id, id: record.value.id, name: territoryName(record.value.name) }
  : department);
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
const directory = computed<Territory[]>(() => {
  if (perspective.value === "region") return catalog.value.regions;
  if (perspective.value === "province") return catalog.value.provinces;
  return scopeMunicipalities.value;
});

const overviewTitle = computed(() => scope.value.level === "department" ? "Explora La Paz" : scope.value.name);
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
      ...(route.query.vista && scope.value.level === "department" ? { vista: route.query.vista } : {}),
      ...(route.query.origen ? { origen: route.query.origen } : {}),
    },
  };
}

function territoryPath(level: MappedTerritoryLevel, id: number): string {
  return "/simred/" + levels.find((entry) => entry.id === level)?.slug + "/" + id;
}

function territoryLink(level: MappedTerritoryLevel | "department", id: number | null, preserveOrigin = false) {
  const { level: originLevel, id: originId } = scope.value;
  return {
    path: level === "department" || id === null ? "/simred" : territoryPath(level, id),
    query: {
      ...(topic.value.id !== "territorio" ? { tema: topic.value.id } : {}),
      ...(preserveOrigin && level === "municipality" && originId && (originLevel === "region" || originLevel === "province")
        ? { origen: territoryPath(originLevel, originId).slice("/simred/".length) } : {}),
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
  if (id === membership && item) return { name: territoryName(item.name), to: territoryLink(isRegion ? "region" : "province", id) };
});

function choosePerspective(level: MappedTerritoryLevel): void {
  if (level === perspective.value) return;
  void navigateTo({ path: route.path, query: { ...route.query, vista: levels.find((item) => item.id === level)?.slug } });
}

function selectTerritory(id: number): void {
  if (scope.value.level !== "municipality") void navigateTo(territoryLink(perspective.value, id, true));
}

function chooseTerritory(event: Event): void {
  const select = event.target as HTMLSelectElement;
  if (select.value === selectedTerritory.value) return;
  const [slug, id] = select.value.split("/");
  const level = levels.find((item) => item.slug === slug);
  if (!level) {
    void navigateTo(territoryLink("department", null));
  } else {
    void navigateTo(territoryLink(level.id, Number(id), true));
  }
}

const selectedTerritory = computed(() => activeLevel.value && record.value
  ? activeLevel.value.slug + "/" + record.value.id
  : "");
const selectorValue = computed(() => {
  if (!normalizedSearch.value) return selectedTerritory.value;
  return choices.value.some(({ slug, items }) => items.some(({ id }) => slug + "/" + id === selectedTerritory.value))
    ? selectedTerritory.value
    : "resultados";
});
const topicsOpen = ref(false);
const topicsToggle = useTemplateRef<HTMLButtonElement>("topicsToggle");
watch(() => route.fullPath, () => { topicsOpen.value = false; });
watch(() => route.path, () => { search.value = ""; });
function closeTopics(): void {
  if (!topicsOpen.value) return;
  topicsOpen.value = false;
  topicsToggle.value?.focus();
}
</script>

<template>
  <div>
    <header class="border-b border-border-soft bg-surface-soft">
      <div class="mx-auto max-w-[1920px] px-4 pt-3 pb-2 sm:px-6 lg:px-8">
        <div class="flex flex-wrap items-center justify-between gap-x-10 gap-y-2">
          <div class="flex items-baseline gap-x-3">
            <NuxtLink to="/simred" class="text-2xl font-bold tracking-tight text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-4">SIMRED</NuxtLink>
            <span class="text-xs font-medium text-body sm:text-sm">Observatorio territorial</span>
          </div>
          <div class="grid w-full min-w-0 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2 md:w-auto md:grid-cols-[10rem_15rem]">
            <label class="min-w-0 text-xs font-semibold">
              Buscar territorio
              <input v-model="search" :disabled="!ready || status !== 'success'" type="search" maxlength="150" class="mt-1 min-h-10 w-full min-w-0 border border-brand-navy/25 bg-white px-2 text-sm font-normal">
            </label>
            <label class="min-w-0 text-xs font-semibold">
              Cambiar de territorio
              <select
                :value="selectorValue"
                :disabled="!ready || status !== 'success'"
                class="mt-1 min-h-10 w-full min-w-0 border border-brand-navy/25 bg-white px-2 text-sm font-normal"
                @change="chooseTerritory"
              >
                <option v-if="normalizedSearch" value="resultados" disabled>{{ choices.some(({ items }) => items.length) ? 'Elige un resultado' : 'Sin coincidencias' }}</option>
                <option value="">Departamento de La Paz</option>
                <template v-for="level in choices" :key="level.id">
                  <optgroup v-if="level.items.length" :label="level.label">
                    <option v-for="entry in level.items" :key="entry.id" :value="level.slug + '/' + entry.id">{{ territoryName(entry.name) }}</option>
                  </optgroup>
                </template>
              </select>
            </label>
          </div>
        </div>
        <nav aria-label="Ubicación territorial" class="mt-2 text-xs text-body">
          <ol class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <li v-if="scope.level === 'department'" aria-current="page">Departamento de La Paz</li>
            <li v-else><NuxtLink :to="territoryLink('department', null)" class="underline underline-offset-2">La Paz</NuxtLink></li>
            <li v-if="origin"><span aria-hidden="true" class="mr-2">/</span><NuxtLink :to="origin.to" class="underline underline-offset-2">{{ origin.name }}</NuxtLink></li>
            <li v-if="scope.level !== 'department'" aria-current="page"><span aria-hidden="true" class="mr-2">/</span>{{ scope.name }}</li>
          </ol>
        </nav>
      </div>
    </header>

    <div class="mx-auto grid max-w-[1920px] min-w-0 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-7 lg:px-8 lg:py-7 xl:grid-cols-[14.75rem_minmax(0,1fr)]">
      <nav aria-label="Temas de SIMRED" class="min-w-0 lg:sticky lg:top-23 lg:self-start" @keydown.esc="closeTopics">
        <p class="hidden px-3 pb-2 text-sm font-bold lg:block">Temas</p>
        <button
          ref="topicsToggle"
          type="button"
          :aria-expanded="topicsOpen"
          aria-controls="simred-topics"
          class="flex min-h-11 w-full items-center justify-between gap-2 border-y border-border-soft bg-surface-soft px-3 py-2 text-left text-sm font-semibold lg:hidden"
          @click="topicsOpen = !topicsOpen"
        >
          <span>Temas <span class="font-normal text-body">/ {{ topic.label }}</span></span>
          <span aria-hidden="true">{{ topicsOpen ? "−" : "+" }}</span>
        </button>
        <ul id="simred-topics" :class="[topicsOpen ? 'block' : 'hidden', 'border-y border-border-soft lg:block']">
          <li v-for="item in observatoryTopics" :key="item.id" class="border-b border-border-soft last:border-0">
            <NuxtLink
              :to="topicLink(item.id)"
              :aria-current="topic.id === item.id ? 'page' : undefined"
              class="flex min-h-11 items-center gap-2.5 border-l-2 py-2 pr-2 pl-2.5 text-[0.8125rem] leading-snug focus-visible:outline-2 focus-visible:-outline-offset-2"
              :class="topic.id === item.id ? 'border-brand-copper bg-brand-cream font-bold text-brand-navy' : 'border-transparent font-medium text-body hover:bg-surface-soft hover:text-heading'"
              @click="topicsOpen = false"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" class="size-4 shrink-0" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path :d="item.icon" /></svg>
              {{ item.label }}
            </NuxtLink>
          </li>
        </ul>
      </nav>

      <div class="min-w-0">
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
        <template v-else>
          <header class="mb-4 border-b border-border-soft pb-3">
            <h1 class="text-[clamp(1.65rem,3vw,2.25rem)] leading-tight font-bold text-heading">{{ title }}</h1>
            <p class="mt-1.5 text-sm leading-relaxed text-body">
              <template v-if="topic.id === 'territorio' && scope.level === 'department'">Busca un territorio por nombre o selecciónalo en el mapa.</template>
              <template v-else-if="topic.id === 'territorio'">Consulta sus delimitaciones y relaciones territoriales publicadas.</template>
              <template v-else><strong class="font-semibold text-heading">{{ scope.name }}.</strong> {{ topic.description }}</template>
            </p>
          </header>

          <ObservatoryExplorer
            v-if="topic.id === 'territorio'"
            :scope="scope"
            :level="perspective"
            :directory="directory"
            :search="normalizedSearch"
            :catalog="catalog"
            :record="record"
            :municipality="municipalRecord"
            :link-for="territoryLink"
            :projects-link="topicLink('proyectos')"
            :budget-link="topicLink('presupuesto')"
            @perspective="choosePerspective"
            @select="selectTerritory"
          />
          <LazyObservatoryProjects v-else-if="topic.id === 'proyectos'" :scope="scope" />
          <LazyObservatoryBudget v-else-if="topic.id === 'presupuesto'" :scope="scope" :municipalities="scopeMunicipalities" />
          <template v-else-if="isIndicatorTopic(topic.id)">
            <LazyObservatoryInfrastructure v-if="topic.id === 'infraestructura'" :scope="scope" :projects-link="topicLink('proyectos')" />
            <LazyObservatoryIndicators
              v-if="topic.id !== 'infraestructura' || demoEnabled"
              :topic="topic.id"
              :scope="scope"
              :municipalities="scopeMunicipalities"
              :enabled="demoEnabled"
              @select="(id) => navigateTo(territoryLink('municipality', id, true))"
            />
          </template>
        </template>
      </div>
    </div>
  </div>
</template>
