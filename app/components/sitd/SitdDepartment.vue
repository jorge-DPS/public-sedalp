<script setup lang="ts">
import type { ObservatoryBoundaryLevel } from "~/composables/useObservatoryBoundaries";
import type { SitdScope } from "~/composables/useSitdData";
import type { SimredCatalog, SimredLink } from "~/types/simred";
import { areaShares } from "~/utils/departmentStats";
import { activeTopics, soonTopics, type DepartmentTopic } from "~/utils/departmentTopics";
import { count, mmBsShort, regionShortName } from "~/utils/simredFormat";

const props = defineProps<{ topic?: DepartmentTopic; catalog: SimredCatalog; catalogStatus: string; scope?: SitdScope | null; status: string; link: SimredLink }>();
defineEmits<{ retry: []; retryCatalog: [] }>();

const { data: population, status: populationStatus, refresh: reloadPopulation } = usePopulation();

/* Los límites pesan varios megas: se piden cuando la página ya responde y quedan guardados para los demás niveles. */
const boundaryLevels = ref<ObservatoryBoundaryLevel[]>([]);
const { boundaries, failed: mapsFailed, retry: retryMaps } = useObservatoryBoundaries(boundaryLevels);
onNuxtReady(() => { boundaryLevels.value = ["region", "province", "municipality"]; });
/** Parte del territorio de cada región, según los límites publicados. */
const territory = computed(() => {
  const features = boundaries.value.region ?? [];
  const shares = areaShares(features);
  return new Map(features.map((feature, index) => [feature.properties.region_id ?? 0, shares[index] ?? 0]));
});
const widest = computed(() => {
  const [id, share] = [...territory.value].sort((a, b) => b[1] - a[1])[0] ?? [];
  const region = props.catalog.regions.find((item) => item.id === id);
  return region && share ? { name: regionShortName(region.name), share } : undefined;
});

const next = computed(() => props.topic ? activeTopics[(activeTopics.findIndex((item) => item.id === props.topic!.id) + 1) % activeTopics.length] : undefined);
const nextFigure = computed(() => {
  const people = population.value?.censuses.at(-1)?.population;
  if (next.value?.id === "poblacion") return people ? `${count(people)} personas` : "";
  return props.scope ? `${count(props.scope.count)} proyectos por Bs ${mmBsShort(props.scope.cost)} millones` : "";
});
const topicLink = (id: string) => ({ path: "/simred", query: { tema: id } });
const names = new Intl.ListFormat("es", { type: "disjunction" }).format(activeTopics.map((item) => item.label));

/** En celular, con una temática abierta, la lista se despliega con «Cambiar temática». */
const open = ref(false);
const toggle = useTemplateRef("toggle");
function closeList(): void {
  if (!open.value) return;
  open.value = false;
  toggle.value?.focus();
}

const split = useTemplateRef("split");
const announcement = ref("");
watch(() => props.topic?.id, () => {
  open.value = false;
  // Si ya se bajó dentro de una temática, la nueva empieza desde su título.
  const top = split.value?.getBoundingClientRect().top ?? 0;
  const offset = split.value ? parseFloat(getComputedStyle(split.value).scrollMarginTop) : 0;
  if (top < offset) split.value?.scrollIntoView();
}, { flush: "post" });
function announce(panel: Element): void {
  announcement.value = panel.querySelector("h2")?.textContent ?? "";
}
</script>

<template>
  <div class="bg-white text-brand-navy">
    <SitdTerritory :catalog="catalog" :catalog-status="catalogStatus" :boundaries="boundaries" :failed="mapsFailed" :widest="widest" :link="link" @retry-catalog="$emit('retryCatalog')" @retry-maps="retryMaps()" />

    <div ref="split" class="split">
      <div class="columns">
        <div :class="['bg-brand-cream', topic ? 'max-lg:sticky max-lg:top-[calc(var(--sitd-header)+52px)] max-lg:z-20 max-lg:border-b max-lg:border-[#cfccc0]' : '']" @keydown.esc="closeList">
          <div v-if="topic" class="content-container flex min-h-16 items-center gap-3 lg:hidden">
            <SitdIcon :path="topic.icon" class="size-10 bg-brand-copper text-white" />
            <span class="grow text-lg font-semibold">{{ topic.label }}</span>
            <button ref="toggle" type="button" class="min-h-11 font-semibold text-[#7a6330] underline underline-offset-4" aria-controls="sitd-tematicas" :aria-expanded="open" @click="open = !open">{{ open ? "Cerrar" : "Cambiar temática" }}</button>
          </div>
          <nav
            id="sitd-tematicas"
            aria-label="Temáticas"
            :class="['index bg-brand-cream', topic ? ['max-lg:absolute max-lg:inset-x-0 max-lg:top-full max-lg:max-h-[calc(100dvh-13rem)] max-lg:overflow-y-auto max-lg:border-b max-lg:border-[#cfccc0]', open ? '' : 'max-lg:hidden'] : '']"
          >
            <p :class="topic ? 'text-sm font-semibold text-body max-lg:hidden' : 'font-semibold max-lg:text-[28px] max-lg:leading-tight lg:text-sm lg:text-body'">Elija una temática</p>
            <p v-if="!topic" class="mt-2 text-body lg:hidden">Empiece por {{ names }}.</p>
            <ul class="mt-3 max-lg:grid max-lg:grid-cols-2 max-lg:gap-3 lg:mt-2">
              <li v-for="item in activeTopics" :key="item.id">
                <NuxtLink :to="topicLink(item.id)" :aria-current="item.id === topic?.id ? 'page' : undefined" :class="['row', item.id === topic?.id ? 'current' : 'max-lg:bg-white lg:hover:bg-[#e6e2d1]']" @click="open = false">
                  <SitdIcon :path="item.icon" :class="['size-12 text-white lg:size-10', item.id === topic?.id ? 'bg-brand-copper' : 'bg-brand-navy']" />
                  <span :class="['text-lg', item.id === topic?.id ? 'font-semibold' : 'font-medium']">{{ item.label }}</span>
                </NuxtLink>
              </li>
            </ul>

            <p id="sitd-proximas" class="mt-7 text-sm font-semibold text-body">Próximamente</p>
            <ul aria-labelledby="sitd-proximas" class="mt-2 text-[#5e636b] max-lg:grid max-lg:grid-cols-4 max-lg:gap-x-2 max-lg:gap-y-5 max-lg:pt-2">
              <li v-for="item in soonTopics" :key="item.id" class="flex items-center gap-3 max-lg:flex-col max-lg:gap-2 max-lg:text-center lg:min-h-[46px]" aria-disabled="true">
                <SitdIcon :path="item.icon" class="size-10 bg-[#e4e0d2] lg:size-8" />
                <span class="text-xs leading-tight sm:text-sm lg:text-[15px]">{{ item.label }}</span>
              </li>
            </ul>
          </nav>
        </div>

        <div :class="['panel', topic ? '' : 'max-lg:hidden', topic?.id === 'poblacion' ? 'wide' : '']">
          <p class="sr-only" aria-live="polite">{{ announcement }}</p>
          <Transition name="panel" mode="out-in" @after-enter="announce">
            <div :key="topic?.id ?? 'entrada'">
              <div v-if="!topic" class="flex items-start gap-8 pt-14">
                <svg viewBox="0 0 64 32" class="mt-3 w-20 shrink-0 text-brand-copper" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M62 16H3M16 3 3 16l13 13" /></svg>
                <div>
                  <h2 class="text-[42px] font-semibold leading-[1.15] xl:text-[52px]">Elija una temática</h2>
                  <p class="mt-4 max-w-[46ch] text-xl leading-relaxed text-body">Empiece por {{ names }} en la barra de la izquierda. Aquí verá su información.</p>
                </div>
              </div>
              <SitdPopulation v-else-if="topic.id === 'poblacion'" :population="population" :status="populationStatus" @retry="reloadPopulation()" />
              <SitdProjects v-else :scope="scope" :status="status" :regions="catalog.regions" :municipalities="catalog.municipalities.length" :population="population" :population-status="populationStatus" @retry="$emit('retry')" @retry-population="reloadPopulation()" />
            </div>
          </Transition>
        </div>
      </div>
    </div>

    <section v-if="next" class="bg-brand-navy text-simred-sky" aria-label="Siguiente temática">
      <AppContainer class="flex flex-wrap items-center gap-x-5 gap-y-4 py-7">
        <SitdIcon :path="next.icon" class="size-14 bg-simred-sand text-brand-navy" />
        <p class="min-w-0 grow basis-52">
          <span class="block text-sm">Siguiente temática</span>
          <b class="block text-2xl font-semibold text-white">{{ next.label }}</b>
          <span class="tabular-nums">{{ nextFigure }}</span>
        </p>
        <NuxtLink :to="topicLink(next.id)" class="inline-flex min-h-12 items-center rounded-md bg-simred-sand px-6 font-semibold text-brand-navy hover:bg-white">Ver {{ next.label.toLowerCase() }}<span aria-hidden="true">&nbsp;→</span></NuxtLink>
      </AppContainer>
    </section>

    <div class="border-t border-border-soft">
      <AppContainer>
        <p class="flex flex-wrap gap-x-8 gap-y-2 py-6 text-sm text-body">
          <b class="font-semibold text-brand-navy">Fuentes</b>
          <span v-if="population?.censuses.length">Población: INE, censos {{ population.censuses.map((item) => item.year).join(", ") }}</span>
          <span>Proyectos: Gobernación, POA 2027; ABC, Agenda de proyectos, mayo 2026</span>
          <span>Mapas: SEDALP, límites territoriales</span>
          <span>Superficie: cifra referencial</span>
        </p>
      </AppContainer>
    </div>
  </div>
</template>

<style scoped>
.split {
  container-type: inline-size;
  scroll-margin-top: calc(var(--sitd-header) + 52px);
}

/* --edge: margen de content-container, medido sobre el ancho de la página. */
.columns {
  --edge: max(var(--page-gutter), 50cqw - var(--page-width) / 2);
}

.index {
  padding: 1.5rem var(--edge) 1.75rem;
}

.panel {
  padding: 2.25rem var(--edge) 3.5rem;
}

.row {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.625rem;
  padding: 1.25rem 0.75rem;
  border-radius: 0.375rem;
  transition: background-color 0.15s;
}

.row:focus-visible {
  outline: 3px solid var(--color-brand-copper);
  outline-offset: -3px;
}

.current {
  background: #fff;
  box-shadow: inset 4px 0 var(--color-brand-copper);
}

.panel-enter-active,
.panel-leave-active {
  transition: opacity 0.09s ease;
}

.panel-enter-from,
.panel-leave-to {
  opacity: 0;
}

@media (min-width: 64rem) {
  .columns {
    display: grid;
    grid-template-columns: calc(var(--edge) + 17.5rem) minmax(0, 1fr);
  }

  .index {
    padding: 1.75rem 0 1.75rem var(--edge);
  }

  .panel {
    min-height: 38rem;
    padding: 3rem var(--edge) 4rem clamp(2rem, 3.4cqw, 3.5rem);
  }

  .wide {
    padding: 4rem 2.5rem 4rem clamp(2.5rem, 5cqw, 4.5rem);
  }

  /* El fondo de la fila sobresale a la izquierda para que los íconos sigan la línea del contenido. */
  .row {
    flex-direction: row;
    gap: 0.875rem;
    min-height: 62px;
    margin-left: -1.25rem;
    padding: 0 1rem 0 1.25rem;
    border-radius: 0;
  }
}

/* Fijo solo si cabe entero en la ventana. */
@media (min-width: 64rem) and (min-height: 760px) {
  .index {
    position: sticky;
    top: calc(var(--sitd-header) + 52px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .panel-enter-active,
  .panel-leave-active,
  .row {
    transition: none;
  }
}
</style>
