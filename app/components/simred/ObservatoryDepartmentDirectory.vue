<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { territoryColor } from "~/composables/usePublicTerritorialBoundaries";
import type { MappedTerritoryLevel, ObservatoryCatalog, Territory } from "~/types/observatory";
import { normalizeMapSearch } from "~/utils/maps/presentation";

const props = defineProps<{
  level: MappedTerritoryLevel;
  directory: Territory[];
  catalog: ObservatoryCatalog;
  mapHighlight?: number;
  linkFor: (level: MappedTerritoryLevel, id: number) => RouteLocationRaw;
}>();
const emit = defineEmits<{ highlight: [id: number | undefined] }>();

const query = ref("");
const searchScope = ref<"view" | "all">("all");
const list = useTemplateRef<HTMLUListElement>("list");
const labels = {
  region: { singular: "Región", plural: "Regiones" },
  province: { singular: "Provincia", plural: "Provincias" },
  municipality: { singular: "Municipio", plural: "Municipios" },
} as const;

const term = computed(() => normalizeMapSearch(query.value));
const searchingAll = computed(() => Boolean(term.value) && searchScope.value === "all");
const rows = computed(() => {
  const normalize = (entries: Territory[], level: MappedTerritoryLevel) => entries
    .filter(({ name }) => normalizeMapSearch(name).includes(term.value))
    .map((territory) => ({ ...territory, level }));

  return searchingAll.value ? [
    ...normalize(props.catalog.regions, "region"),
    ...normalize(props.catalog.provinces, "province"),
    ...normalize(props.catalog.municipalities, "municipality"),
  ] : normalize(props.directory, props.level);
});

const municipalCounts = computed(() => {
  const counts = { region: new Map<number, number>(), province: new Map<number, number>() };
  for (const { region_id, province_id } of props.catalog.municipalities) {
    if (region_id !== null) counts.region.set(region_id, (counts.region.get(region_id) ?? 0) + 1);
    if (province_id !== null) counts.province.set(province_id, (counts.province.get(province_id) ?? 0) + 1);
  }
  return counts;
});

function displayName(name: string): string {
  return name === name.toLocaleUpperCase("es-BO")
    ? name.toLocaleLowerCase("es-BO").replace(/(^|\s)\p{L}/gu, (letter) => letter.toLocaleUpperCase("es-BO"))
    : name;
}

function rowDetail(level: MappedTerritoryLevel, id: number): string {
  const type = searchingAll.value ? labels[level].singular : "";
  if (level === "municipality") return type;
  const count = municipalCounts.value[level].get(id) ?? 0;
  const membership = count === 1 ? "1 municipio" : count + " municipios";
  return type ? type + " · " + membership : membership;
}

watch(() => props.level, () => {
  query.value = "";
  if (list.value) list.value.scrollTop = 0;
});
watch(() => props.mapHighlight, (id) => {
  if (id === undefined || !list.value) return;
  const row = list.value.querySelector<HTMLElement>(`[data-territory="${props.level}-${id}"]`);
  if (!row) return;
  const frame = list.value.getBoundingClientRect();
  const target = row.getBoundingClientRect();
  if (target.top < frame.top) list.value.scrollTop += target.top - frame.top;
  else if (target.bottom > frame.bottom) list.value.scrollTop += target.bottom - frame.bottom;
}, { flush: "post" });

function highlight(level: MappedTerritoryLevel, id?: number): void {
  emit("highlight", level === props.level ? id : undefined);
}
</script>

<template>
  <aside aria-label="Directorio territorial" class="min-w-0 self-start border border-border-soft bg-white">
    <div class="border-b border-border-soft bg-surface-soft px-4 pt-3.5 pb-3">
      <h2 class="text-base leading-tight font-bold text-heading">Directorio territorial</h2>
      <p class="mt-1 text-xs text-body" role="status">
        <span class="font-semibold text-heading">{{ searchingAll ? 'Todo el catálogo' : labels[level].plural }}</span>
        <span aria-hidden="true"> · </span>
        {{ rows.length }} {{ rows.length === 1 ? 'resultado' : 'resultados' }}
      </p>
    </div>

    <div class="border-b border-border-soft px-4 pt-3 pb-2">
      <label for="busqueda-territorial" class="block text-xs font-semibold text-heading">Buscar territorio</label>
      <div class="relative mt-1">
        <svg aria-hidden="true" viewBox="0 0 24 24" class="pointer-events-none absolute inset-y-0 left-3 my-auto size-4 text-body" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 4 4" /></svg>
        <input
          id="busqueda-territorial"
          v-model="query"
          type="search"
          maxlength="150"
          class="min-h-11 w-full min-w-0 scroll-mt-24 border border-brand-navy/25 bg-white py-2 pr-3 pl-9 text-sm text-heading focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-navy"
        >
      </div>
      <fieldset class="mt-1 flex flex-wrap gap-x-4">
        <legend class="sr-only">Ámbito de búsqueda</legend>
        <label class="flex min-h-8 items-center gap-1.5 text-xs text-heading">
          <input v-model="searchScope" type="radio" name="ambito-territorial" value="view" class="accent-brand-navy"> En esta vista
        </label>
        <label class="flex min-h-8 items-center gap-1.5 text-xs text-heading">
          <input v-model="searchScope" type="radio" name="ambito-territorial" value="all" class="accent-brand-navy"> Todo el catálogo
        </label>
      </fieldset>
    </div>

    <ul v-if="rows.length" ref="list" class="max-h-[min(23rem,48svh)] min-w-0 overflow-y-auto lg:max-h-[clamp(20rem,46svh,32rem)]">
      <li v-for="entry in rows" :key="entry.level + '-' + entry.id" class="border-b border-border-soft last:border-0">
        <NuxtLink
          :to="linkFor(entry.level, entry.id)"
          :data-territory="entry.level + '-' + entry.id"
          :data-map-highlighted="entry.level === level && entry.id === mapHighlight ? 'true' : undefined"
          class="flex min-h-12 items-center gap-2.5 px-4 py-2 text-sm font-medium text-heading hover:bg-surface-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-navy data-[map-highlighted=true]:bg-brand-cream"
          no-prefetch
          @focus="highlight(entry.level, entry.id)"
          @blur="highlight(entry.level)"
          @pointerenter="highlight(entry.level, entry.id)"
          @pointerleave="highlight(entry.level)"
        >
          <span class="size-3 shrink-0 border border-black/20" :style="{ backgroundColor: territoryColor(entry.color) }" aria-hidden="true" />
          <span class="min-w-0 flex-1">
            <span class="block leading-snug wrap-break-word">{{ displayName(entry.name) }}</span>
            <span v-if="rowDetail(entry.level, entry.id)" class="mt-0.5 block text-xs font-normal text-body">{{ rowDetail(entry.level, entry.id) }}</span>
          </span>
          <svg aria-hidden="true" viewBox="0 0 24 24" class="size-4 shrink-0 text-brand-copper-dark" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6" /></svg>
        </NuxtLink>
      </li>
    </ul>
    <p v-else class="px-4 py-4 text-sm text-body">
      {{ term ? 'No se encontraron territorios con ese nombre.' : 'El catálogo no contiene territorios para esta perspectiva.' }}
    </p>
  </aside>
</template>
