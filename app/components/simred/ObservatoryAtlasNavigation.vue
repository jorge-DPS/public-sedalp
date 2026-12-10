<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { territoryColor } from "~/composables/usePublicTerritorialBoundaries";
import type { MappedTerritoryLevel, Municipality, ObservatoryCatalog, Territory, TerritoryContext, TerritoryLevel } from "~/types/observatory";
import { normalizeMapSearch } from "~/utils/maps/presentation";

const props = defineProps<{
  scope: TerritoryContext;
  catalog: ObservatoryCatalog;
  perspective: MappedTerritoryLevel;
  municipalities: Municipality[];
  mapHighlight?: number;
  origin?: { name: string; to: RouteLocationRaw };
  linkFor: (level: TerritoryLevel, id?: number | null, preserveOrigin?: boolean) => RouteLocationRaw;
}>();
const emit = defineEmits<{ perspective: [level: MappedTerritoryLevel]; highlight: [id: number | undefined] }>();
const levels = [
  { id: "region", catalog: "regions", name: "Regiones", singular: "Región" },
  { id: "province", catalog: "provinces", name: "Provincias", singular: "Provincia" },
  { id: "municipality", catalog: "municipalities", name: "Municipios", singular: "Municipio" },
] as const;
const query = ref("");
const details = useTemplateRef<HTMLDetailsElement>("details");
const activeLevel = computed(() => levels.find(({ id }) => id === props.perspective) ?? levels[0]);
const searchTerm = computed(() => normalizeMapSearch(query.value));
const searchResults = computed(() => searchTerm.value ? levels.flatMap((level) =>
  props.catalog[level.catalog].filter((item) => normalizeMapSearch(item.name).includes(searchTerm.value))
    .map((item) => ({ ...item, level: level.id, type: level.singular })),
) : []);
const directory = computed<Territory[]>(() => props.scope.level === "department"
  ? props.catalog[activeLevel.value.catalog] : props.municipalities);
const directoryLevel = computed(() => props.scope.level === "department" ? props.perspective : "municipality");

watch([() => props.scope.level, () => props.scope.id, () => props.perspective], () => {
  query.value = "";
  if (details.value) details.value.open = false;
});
function displayName(name: string): string {
  return name === name.toLocaleUpperCase("es-BO")
    ? name.toLocaleLowerCase("es-BO").replace(/(^|\s)\p{L}/gu, (part) => part.toLocaleUpperCase("es-BO"))
    : name;
}
function highlight(level: MappedTerritoryLevel, id?: number): void {
  emit("highlight", level === directoryLevel.value ? id : undefined);
}
</script>

<template>
  <section id="simred-map-panel" class="min-w-0 scroll-mt-24" tabindex="-1" aria-labelledby="simred-explore-title">
    <div class="border-b border-border-soft pb-2">
      <NuxtLink :to="linkFor('department')" class="inline-flex text-xl font-bold leading-snug text-heading focus-visible:outline-2">SIMRED</NuxtLink>
      <h2 id="simred-explore-title" class="mt-1 text-sm font-semibold text-body">Explora el territorio</h2>
    </div>

    <div class="mt-3 flex flex-wrap items-center justify-between gap-x-3 text-xs text-body">
      <span><span class="font-semibold text-heading">Mapa de</span> {{ scope.level === "department" ? "La Paz" : scope.name }}</span>
      <NuxtLink v-if="origin" :to="origin.to" class="inline-flex min-h-9 items-center font-semibold text-heading underline underline-offset-3">Volver a {{ origin.name }}</NuxtLink>
      <NuxtLink v-else-if="scope.level !== 'department'" :to="linkFor('department')" class="inline-flex min-h-9 items-center font-semibold text-heading underline underline-offset-3">Volver al departamento</NuxtLink>
      <a href="#simred-topic-panel" class="inline-flex min-h-9 items-center font-semibold text-heading underline underline-offset-3 lg:sr-only lg:focus:not-sr-only">Ir a sectores y datos</a>
    </div>

    <div class="mt-2" role="search" aria-label="Catálogo territorial">
      <label for="atlas-territory-search" class="block text-xs font-semibold">Buscar región, provincia o municipio</label>
      <div class="relative mt-1">
        <svg aria-hidden="true" viewBox="0 0 24 24" class="pointer-events-none absolute inset-y-0 left-3 my-auto size-4 text-body" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 4 4" /></svg>
        <input id="atlas-territory-search" v-model="query" type="search" maxlength="150" class="min-h-11 w-full min-w-0 border border-brand-navy/25 bg-white py-2 pr-3 pl-9 text-sm focus-visible:outline-2 focus-visible:outline-brand-navy">
      </div>
      <template v-if="searchTerm">
        <p class="mt-1 text-xs text-body" role="status">
          {{ searchResults.length > 8 ? '8 de ' + searchResults.length + ' resultados. Acota la búsqueda para ver otros territorios.' : searchResults.length === 1 ? '1 resultado' : searchResults.length + ' resultados' }}
        </p>
        <ul v-if="searchResults.length" class="mt-1 divide-y divide-border-soft border border-border-soft">
          <li v-for="entry in searchResults.slice(0, 8)" :key="entry.level + '-' + entry.id">
            <NuxtLink :to="linkFor(entry.level, entry.id, true)" no-prefetch class="flex min-h-10 flex-wrap items-center justify-between gap-x-3 px-2 py-1 text-sm font-medium hover:bg-surface-soft focus-visible:-outline-offset-2" @focus="highlight(entry.level, entry.id)" @blur="highlight(entry.level)" @pointerenter="highlight(entry.level, entry.id)" @pointerleave="highlight(entry.level)" @click="query = ''">
              <span>{{ displayName(entry.name) }}</span><span class="text-xs font-normal text-body">{{ entry.type }}</span>
            </NuxtLink>
          </li>
        </ul>
      </template>
    </div>

    <div v-if="scope.level === 'department'" class="mt-2 flex flex-wrap border-b border-border-soft" role="group" aria-label="Perspectiva territorial">
      <button v-for="level in levels" :key="level.id" type="button" :aria-pressed="level.id === perspective" class="min-h-11 border-b-2 px-2.5 text-sm focus-visible:-outline-offset-2" :class="level.id === perspective ? 'border-brand-copper bg-surface-soft font-bold' : 'border-transparent text-body hover:bg-surface-soft'" @click="emit('perspective', level.id)">{{ level.name }}</button>
    </div>

    <div class="mt-3 min-w-0"><slot /></div>

    <details v-if="directory.length" ref="details" class="mt-3 border border-border-soft bg-white">
      <summary class="min-h-11 cursor-pointer bg-surface-soft px-3 py-2.5 text-sm font-semibold">
        {{ scope.level === "department" ? 'Directorio territorial' : 'Directorio municipal' }}
        <span class="font-normal text-body">({{ directory.length }})</span>
      </summary>
      <ul class="divide-y divide-border-soft lg:max-h-48 lg:overflow-y-auto">
        <li v-for="entry in directory" :key="entry.id">
          <NuxtLink
            :to="linkFor(directoryLevel, entry.id, true)"
            no-prefetch
            :data-territory="directoryLevel + '-' + entry.id"
            :data-map-highlighted="entry.id === mapHighlight ? 'true' : undefined"
            class="flex min-h-10 items-center gap-2 px-3 py-2 text-sm font-medium hover:bg-surface-soft focus-visible:-outline-offset-2 data-[map-highlighted=true]:bg-brand-cream"
            @pointerenter="highlight(directoryLevel, entry.id)"
            @pointerleave="highlight(directoryLevel)"
            @focus="highlight(directoryLevel, entry.id)"
            @blur="highlight(directoryLevel)"
          >
            <span class="size-3 shrink-0 border border-black/20" :style="{ backgroundColor: territoryColor(entry.color) }" aria-hidden="true" />
            <span class="min-w-0 flex-1 wrap-break-word">{{ displayName(entry.name) }}</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" class="size-4 shrink-0 text-brand-copper-dark" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6" /></svg>
          </NuxtLink>
        </li>
      </ul>
    </details>
  </section>
</template>
