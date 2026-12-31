<script setup lang="ts">
import { observatoryBoundaryId, type ObservatoryBoundaryLevel } from "~/composables/useObservatoryBoundaries";
import type { Population } from "~/composables/usePopulation";
import type { SimredLink } from "~/types/simred";
import type { DepartmentTopic } from "~/utils/departmentTopics";
import { emblemOf, groupBy, outline, type Emblem } from "~/utils/emblems";
import { during, type Box } from "~/utils/regionCamera";
import { plain } from "~/utils/populationStats";
import { LEVELS, type TerritoryFacts, type TerritoryKind } from "~/utils/territoryStats";

/** Un nivel territorial: el mapa con la lista para elegir y, al acercarse, el territorio elegido con sus datos. */
const props = defineProps<{ level: TerritoryKind; territories: TerritoryFacts[]; openId?: number; topic?: DepartmentTopic; population?: Population | null; populationStatus: string; link: SimredLink }>();
defineEmits<{ retryPopulation: [] }>();

const { focusId, progress } = useRegionZoom(() => props.openId);
const active = ref(props.openId);

/* Los límites se piden solo en el navegador; los municipales pesan más y esperan a que se señale un territorio. */
const levels = ref<ObservatoryBoundaryLevel[]>([]);
const { boundaries, failed, retry } = useObservatoryBoundaries(levels);
const both = (): ObservatoryBoundaryLevel[] => [...new Set<ObservatoryBoundaryLevel>([props.level, "municipality"])];
const scrollBehavior = (): ScrollBehavior => matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
const section = useTemplateRef<HTMLElement>("section");
onMounted(() => {
  levels.value = active.value === undefined ? [props.level] : both();
  // Al llegar desde otro nivel con la página bajada, el territorio empieza desde arriba.
  if (section.value!.getBoundingClientRect().top < 0) section.value!.scrollIntoView();
});

const map = useTemplateRef<HTMLElement>("map");
watch(active, () => {
  levels.value = both();
  // En pantallas angostas los datos salen sobre la lista: se acercan a la vista.
  if (progress.value === 0 && !matchMedia("(min-width: 64rem)").matches) map.value?.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
}, { flush: "post" });

const focus = computed(() => props.territories.find((item) => item.id === focusId.value));
const pointed = computed(() => props.territories.find((item) => item.id === active.value));

/* Municipios: buscador y contorno de la provincia del señalado. */
const search = ref("");
const field = useId();
const found = computed(() => props.territories.filter((item) => plain(item.name).includes(plain(search.value))));
const mates = computed(() => props.level === "municipality" && pointed.value && !pointed.value.alone ? pointed.value.municipalities.map((item) => item.id) : undefined);
/** La silueta de cada provincia; en Municipios se arma con los suyos. */
const emblems = computed(() => {
  const features = boundaries.value[props.level];
  if (props.level === "region" || !features) return new Map<number, Emblem>();
  const provinceOf = new Map(props.territories.map((item) => [item.id, props.level === "province" ? item.id : item.province?.id]));
  const shapes = outline(features)!.shapes.map((shape, index) => ({ ...shape, province: provinceOf.get(observatoryBoundaryId(features[index]!, props.level)!) }));
  return new Map([...groupBy(shapes, (shape) => shape.province ?? 0)].map(([id, own]) => [id, emblemOf(own)!]));
});

/* El acercamiento termina justo donde queda el mapa del territorio: el encuadre sale de ese mapa y de su lugar en la página. */
const picker = useTemplateRef<{ stage: HTMLElement | null }>("picker");
const near = ref<Box>();
let placed: [Box, HTMLElement, HTMLElement] | undefined;
function aim(): void {
  const stage = picker.value?.stage?.getBoundingClientRect();
  if (!placed || !stage) return;
  const [camera, element, origin] = placed;
  const from = origin.getBoundingClientRect();
  const unit = camera.width / element.clientWidth;
  near.value = { x: camera.x - (from.left - stage.left) * unit, y: camera.y - (from.bottom - stage.top) * unit, width: stage.width * unit, height: stage.height * unit };
}
function place(camera: Box, element: HTMLElement, origin: HTMLElement): void {
  placed = [camera, element, origin];
  if (progress.value < 0.2) aim();
}

/* La lista se va en el primer cuarto del recorrido y los datos llegan al final. */
const choosing = computed(() => 1 - during(progress.value, 0, 0.25));
const arriving = computed(() => during(progress.value, 0.75, 1));
const view = useTemplateRef<{ focus: () => void }>("view");
const title = useTemplateRef<HTMLElement>("title");
watch(() => props.openId, (id) => {
  if (id !== undefined) {
    active.value = id;
    near.value = undefined;
    placed = undefined;
  }
  section.value?.scrollIntoView({ block: "start", behavior: scrollBehavior() });
});
/* La lista larga deja el mapa fijo: mientras la página sube, la llegada se vuelve a medir. */
watch(progress, (value) => { if (value > 0 && value < 1) aim(); });
/* Al volver, el mapa para elegir se monta de nuevo: ahí se mide. */
watch(picker, (value) => { if (value && progress.value > 0.5) aim(); }, { flush: "post" });
/* Al terminar, el foco pasa al título de lo que se ve. */
watch(progress, (value) => {
  if (value === 1) view.value?.focus();
  if (value === 0) title.value?.focus({ preventScroll: true });
}, { flush: "post" });
</script>

<template>
  <section ref="section" class="grid scroll-mt-[calc(var(--sitd-header)+52px)] bg-white text-brand-navy *:[grid-area:1/1]" :class="progress > 0 && progress < 1 ? 'overflow-clip' : ''" :aria-label="LEVELS[level].title">
    <div v-if="progress < 1" class="min-w-0" :inert="progress > 0">
      <AppContainer class="py-10 lg:py-14">
        <div :class="['relative grid gap-y-7 lg:min-h-[680px] lg:content-start xl:min-h-[780px]', level === 'municipality' ? 'pick-long' : '']">
          <div :class="['relative z-[1] lg:ml-[580px]', level === 'municipality' ? 'xl:ml-[660px]' : 'xl:ml-[700px]']" :style="{ opacity: choosing }">
            <h2 ref="title" tabindex="-1" class="text-balance text-[28px] font-semibold leading-tight tracking-[-0.01em] outline-none sm:text-[38px]">{{ LEVELS[level].title }}</h2>
            <p class="mt-1.5 text-[17.5px] text-body">{{ LEVELS[level].lead }}</p>
            <template v-if="level === 'municipality'">
              <label :for="field" class="sr-only">Buscar municipio</label>
              <div class="relative mt-5">
                <svg viewBox="0 0 24 24" class="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m16.5 16.5 4.5 4.5" /></svg>
                <input :id="field" v-model="search" type="search" autocomplete="off" placeholder="Escriba el nombre de un municipio" class="h-[50px] w-full rounded-[6px] border-[1.5px] border-[#7d89a0] bg-white pl-12 pr-3.5 text-base placeholder:text-[#525862] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-copper" @keydown.enter="found.length === 1 && navigateTo(link(level, found[0]!.id))">
              </div>
              <p class="sr-only" role="status">{{ !search ? "" : found.length === 1 ? "1 municipio" : `${found.length} municipios` }}</p>
            </template>
          </div>

          <div ref="map" :class="['scroll-mt-36 lg:absolute lg:inset-x-0 lg:top-0', level === 'municipality' ? 'min-h-[280px] lg:bottom-0' : 'min-h-[340px]']">
            <p v-if="failed && !boundaries[level]" role="alert">No se pudo cargar el mapa. <button type="button" class="min-h-11 font-semibold underline underline-offset-4" @click="retry()">Reintentar</button></p>
            <p v-else-if="!boundaries[level]" role="status" class="text-body">Cargando el mapa…</p>
            <SitdPickMap v-else ref="picker" v-model:active="active" :class="level === 'municipality' ? 'relative lg:sticky lg:top-(--pick-top)' : 'relative'" :level="level" :mates="mates" :boundaries="boundaries[level]!" :focus-id="focusId" :progress="progress" :near="near" @enter="navigateTo(link(level, $event))">
              <SitdPickCard v-if="pointed" :level="level" :territory="pointed" :to="link(level, pointed.id)" />
            </SitdPickMap>
          </div>

          <div :class="['relative lg:ml-[580px]', level === 'municipality' ? 'xl:ml-[660px]' : 'xl:ml-[700px]']" :style="{ opacity: choosing }">
            <SitdPickList v-model:active="active" :level="level" :territories="territories" :emblems="emblems" :search="search" :to="(id) => link(level, id)" :to-province="(id) => link('province', id)" @clear="search = ''" />
            <p v-if="populationStatus === 'error'" role="alert" class="mt-5 text-body">No se pudo consultar la población. <button type="button" class="min-h-11 font-semibold underline underline-offset-4" @click="$emit('retryPopulation')">Reintentar</button></p>
          </div>
        </div>
        <p class="mt-10 border-t border-[#dcdfe5] pt-5 text-sm leading-relaxed text-body" :style="{ opacity: choosing }">Población: INE, Censo 2024. Superficie aproximada, calculada con los límites territoriales del SITD.</p>
      </AppContainer>
    </div>
    <SitdPlace v-if="focus && progress > 0" ref="view" :key="focus.id" class="relative min-w-0" :style="progress < 1 ? { opacity: arriving } : undefined" :inert="progress < 1" :level="level" :facts="focus" :topic="topic" :municipal="boundaries.municipality" :frame="boundaries[level]" :population="population" :population-status="populationStatus" :map-failed="failed" :link="link" @retry-population="$emit('retryPopulation')" @placed="place" @retry-map="retry()" />
  </section>
</template>

<style scoped>
/* La lista de municipios es larga: su mapa se queda entero en el centro de la ventana. */
.pick-long {
  --bar: calc(var(--sitd-header) + 52px);
  --pick-height: clamp(360px, 100dvh - var(--bar) - 32px, 780px);
  --pick-top: min((100dvh + var(--bar) - var(--pick-height)) / 2, var(--bar) + 56px);
}
</style>
