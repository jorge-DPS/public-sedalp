<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import type { MappedTerritoryLevel, Municipality, ObservatoryCatalog, Territory, TerritoryContext } from "~/types/observatory";
import { normalizeMapSearch } from "~/utils/maps/presentation";

const props = defineProps<{
  scope: TerritoryContext;
  level: MappedTerritoryLevel;
  directory: Territory[];
  search: string;
  catalog: ObservatoryCatalog;
  record?: Territory;
  municipality?: Municipality;
  linkFor: (level: MappedTerritoryLevel | "department", id: number | null, preserveOrigin?: boolean) => RouteLocationRaw;
  projectsLink: RouteLocationRaw;
  budgetLink: RouteLocationRaw;
}>();
const emit = defineEmits<{ perspective: [level: MappedTerritoryLevel]; select: [id: number] }>();
const perspectives = [
  { id: "region", label: "Regiones" },
  { id: "province", label: "Provincias" },
  { id: "municipality", label: "Municipios" },
] as const;
const highlightedId = ref<number>();

const visibleIds = computed(() => props.directory.map(({ id }) => id));
const levelLabel = computed(() => perspectives.find(({ id }) => id === props.level)?.label ?? "Territorios");
const filteredDirectory = computed(() => {
  return props.directory.filter(({ name }) => normalizeMapSearch(name).includes(props.search));
});
const code = computed(() => props.municipality?.official_code ?? props.record?.code);

watch([() => props.scope.id, () => props.scope.level, () => props.level], () => {
  highlightedId.value = undefined;
});

function displayName(name: string): string {
  return name === name.toLocaleUpperCase("es-BO")
    ? name.toLocaleLowerCase("es-BO").replace(/(^|\s)\p{L}/gu, (letter) => letter.toLocaleUpperCase("es-BO"))
    : name;
}
function color(value: string | null): string {
  return value && /^#[\da-f]{6}$/i.test(value) ? value : "var(--color-brand-gray)";
}
</script>

<template>
  <div>
    <dl v-if="scope.level === 'department'" class="mb-4 flex flex-wrap gap-x-7 gap-y-1 text-sm">
      <div class="flex items-baseline gap-1.5"><dt class="order-2 text-body">regiones</dt><dd class="font-semibold">{{ catalog.regions.length }}</dd></div>
      <div class="flex items-baseline gap-1.5"><dt class="order-2 text-body">provincias</dt><dd class="font-semibold">{{ catalog.provinces.length }}</dd></div>
      <div class="flex items-baseline gap-1.5"><dt class="order-2 text-body">municipios</dt><dd class="font-semibold">{{ catalog.municipalities.length }}</dd></div>
    </dl>
    <div v-if="scope.level === 'department'" class="mb-3 flex flex-wrap gap-1 border-b border-border-soft" role="group" aria-label="Perspectiva territorial">
      <button
        v-for="view in perspectives"
        :key="view.id"
        type="button"
        class="min-h-11 border-b-2 px-3 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2"
        :class="level === view.id ? 'border-brand-copper font-semibold text-heading' : 'border-transparent text-body hover:text-heading'"
        :aria-pressed="level === view.id"
        @click="emit('perspective', view.id)"
      >{{ view.label }}</button>
    </div>

    <div class="grid min-w-0 gap-5 md:grid-cols-[minmax(0,1fr)_16rem] lg:grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(16rem,19rem)]">
      <div class="min-w-0">
        <ClientOnly>
          <LazyObservatoryMap
            :scope="scope"
            :level="level"
            :visible-ids="visibleIds"
            :highlighted-id="highlightedId"
            :interactive="scope.level !== 'municipality'"
            @select="emit('select', $event)"
          />
          <template #fallback>
            <div class="grid min-h-[22rem] place-items-center border border-border-soft bg-brand-cream text-sm text-body" role="status">Cargando el mapa territorial…</div>
          </template>
        </ClientOnly>
      </div>

      <aside class="min-w-0 border-y border-border-soft py-3 md:border-t-0 md:border-l md:py-0 md:pl-4 lg:border-l-0 lg:py-3 lg:pl-0 xl:border-l xl:py-0 xl:pl-4" :aria-label="scope.level === 'municipality' ? 'Ficha territorial' : 'Directorio territorial'">
        <template v-if="scope.level !== 'municipality'">
          <h2 class="text-base font-bold">{{ scope.level === 'department' ? 'Directorio territorial' : 'Municipios del territorio' }}</h2>
          <p class="mt-2 text-xs font-semibold">{{ levelLabel }} <span class="font-normal text-body">({{ directory.length }})</span></p>
          <p class="sr-only" role="status">{{ filteredDirectory.length }} resultados</p>
          <ul v-if="filteredDirectory.length" class="mt-2 max-h-[25rem] min-w-0 overflow-y-auto pr-1">
            <li v-for="entry in filteredDirectory" :key="entry.id" class="border-b border-border-soft last:border-0">
              <NuxtLink
                :to="linkFor(level, entry.id, true)"
                class="flex min-h-10 items-center gap-2 px-1 py-2 text-sm font-medium text-heading hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2"
                @focus="highlightedId = entry.id"
                @blur="highlightedId = undefined"
                @pointerenter="highlightedId = entry.id"
                @pointerleave="highlightedId = undefined"
              >
                <span class="size-2.5 shrink-0 border border-black/20" :style="{ backgroundColor: color(entry.color) }" aria-hidden="true" />
                <span class="min-w-0 wrap-break-word">{{ displayName(entry.name) }}</span>
              </NuxtLink>
            </li>
          </ul>
          <p v-else class="mt-3 text-sm text-body">{{ search ? 'No se encontraron coincidencias.' : 'El catálogo no contiene territorios para esta selección.' }}</p>
        </template>
        <template v-else>
          <h2 class="text-base font-bold">Ficha territorial</h2>
          <dl class="mt-2 divide-y divide-border-soft text-sm">
            <div class="py-2"><dt class="text-xs text-body">Nivel territorial</dt><dd class="mt-0.5 font-medium">Municipio</dd></div>
            <div class="py-2">
              <dt class="text-xs text-body">Región</dt>
              <dd class="mt-0.5"><NuxtLink v-if="municipality?.region" :to="linkFor('region', municipality.region.id)" class="font-medium underline underline-offset-2">{{ displayName(municipality.region.name) }}</NuxtLink><span v-else>No disponible</span></dd>
            </div>
            <div class="py-2">
              <dt class="text-xs text-body">Provincia</dt>
              <dd class="mt-0.5"><NuxtLink v-if="municipality?.province" :to="linkFor('province', municipality.province.id)" class="font-medium underline underline-offset-2">{{ displayName(municipality.province.name) }}</NuxtLink><span v-else>No disponible</span></dd>
            </div>
          </dl>
        </template>
        <p v-if="code" class="mt-2 text-xs text-body">Código oficial <strong class="font-semibold text-heading">{{ code }}</strong></p>
      </aside>
    </div>
    <section class="mt-5 border-t border-border-soft pt-3" aria-labelledby="simred-publicado">
      <h2 id="simred-publicado" class="text-sm font-bold">Información publicada</h2>
      <p class="mt-1 text-xs leading-relaxed text-body">Fuente territorial, cartografía y catálogo de SEDALP. Los documentos y proyectos se muestran según su publicación.</p>
      <ul class="mt-1.5 flex flex-wrap gap-x-5 text-sm font-medium text-heading">
        <li><NuxtLink :to="projectsLink" class="inline-flex min-h-10 items-center underline underline-offset-3">Proyectos e inversión pública</NuxtLink></li>
        <li><NuxtLink :to="budgetLink" class="inline-flex min-h-10 items-center underline underline-offset-3">POA y documentos municipales</NuxtLink></li>
      </ul>
    </section>
  </div>
</template>
