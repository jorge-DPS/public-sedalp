<script setup lang="ts">
import type { ObservatoryBoundary } from "~/composables/useObservatoryBoundaries";
import type { Population } from "~/composables/usePopulation";
import type { SimredFilter } from "~/composables/useSimredData";
import type { SimredLink } from "~/types/simred";
import { activeTopics, type DepartmentTopic } from "~/utils/departmentTopics";
import { municipalRows } from "~/utils/populationStats";
import type { Box } from "~/utils/regionCamera";
import { count } from "~/utils/simredFormat";
import { territoryCensuses } from "~/utils/territoryCensus";
import type { TerritoryFacts, TerritoryKind } from "~/utils/territoryStats";

/** Una región, provincia o municipio: su franja azul y, debajo, su mapa a la izquierda, sus datos al centro y las temáticas a la derecha. */
const props = defineProps<{ level: TerritoryKind; facts: TerritoryFacts; topic?: DepartmentTopic; municipal?: ObservatoryBoundary[]; frame?: ObservatoryBoundary[]; population?: Population | null; populationStatus: string; mapFailed: boolean; link: SimredLink }>();
const emit = defineEmits<{ placed: [camera: Box, map: HTMLElement, origin: HTMLElement]; retryMap: []; retryPopulation: [] }>();

const topic = computed(() => props.topic ?? activeTopics[0]!);
const topicLink = (id: string) => props.link(props.level, props.facts.id, id);
const visit = (id: number) => props.link("municipality", id);

/* Población: el total y las áreas llegan con la página; sexo y edades, de useCensusAges. */
const own = computed(() => props.level === "municipality" ? [props.facts.id] : props.facts.municipalities.map((item) => item.id));
const { data: ages, status: agesStatus, refresh: reloadAges } = useCensusAges(() => own.value);
const place = computed(() => {
  const { censuses, municipalities = [] } = props.population ?? {};
  if (!censuses || !ages.value) return undefined;
  const near = props.facts.municipalities.map((item) => item.id);
  const members = municipalities.filter((item) => own.value.includes(item.id));
  return {
    name: props.facts.name, of: props.facts.of,
    censuses: territoryCensuses(censuses, members, ages.value), members,
    rows: municipalRows(municipalities.filter((item) => near.includes(item.id)), censuses),
    current: props.level === "municipality" && near.length > 1 ? props.facts.id : undefined,
    group: props.level !== "municipality" ? props.facts.of : !props.facts.alone ? `de la provincia ${props.facts.province!.name}` : `de la región ${props.facts.region?.name ?? ""}`,
  };
});
const status = computed(() => [props.populationStatus, agesStatus.value].includes("error") ? "error" : "pending");
const reload = () => {
  if (!props.population) emit("retryPopulation");
  if (!ages.value) void reloadAges();
};

/* Proyectos */
const filter = computed<SimredFilter | undefined>(() => topic.value.id === "proyectos" ? { [`${props.level}_id`]: props.facts.id } : undefined);
const { data: scope, status: scopeStatus, refresh: reloadScope } = useSitdScope(filter, computed(() => filter.value ? `sitd:${props.level}:${props.facts.id}` : "sitd:none"));

/** En Proyectos, cada municipio lleva en el mapa cuántos tiene. */
const places = computed(() => {
  const projects = topic.value.id === "proyectos" ? scope.value?.projects : undefined;
  return projects ? props.facts.municipalities.map((item) => ({ ...item, name: `${item.name}:\u00a0${count(projects.filter((project) => project.municipalityIds.includes(item.id)).length)}` })) : props.facts.municipalities;
});
const mapNote = computed(() => {
  if (topic.value.id === "proyectos" && scope.value) return props.level === "municipality" ? `Proyectos ${props.facts.of} que también abarcan otros municipios.` : "Proyectos por municipio. Un proyecto puede abarcar más de un municipio.";
  if (props.level !== "municipality" || !props.facts.province) return "";
  return !props.facts.alone ? `Municipios de la provincia ${props.facts.province.name}.` : `Municipios de la región ${props.facts.region?.name}. La provincia ${props.facts.province.name} tiene un solo municipio.`;
});

const origin = useTemplateRef<HTMLElement>("origin");
/* El mapa se queda en el centro de la ventana mientras bajan los datos: hace falta su alto. */
const map = useTemplateRef<HTMLElement>("map");
const mapSize = useElementSize(map);

const strip = useTemplateRef<{ focus: () => void }>("strip");
defineExpose({ focus: () => strip.value?.focus() });

/* Al cambiar de temática con la página bajada, la nueva empieza desde arriba. */
const data = useTemplateRef<HTMLElement>("data");
watch(() => topic.value.id, () => {
  const top = data.value?.getBoundingClientRect().top ?? 0;
  if (data.value && top < parseFloat(getComputedStyle(data.value).scrollMarginTop)) data.value.scrollIntoView();
}, { flush: "post" });
</script>

<template>
  <div class="place">
    <SitdPlaceStrip ref="strip" :level="level" :facts="facts" :frame="frame" :link="link" />
    <div class="columns">
      <div class="panel">
        <div ref="origin" />
        <div ref="map" class="map" :style="mapSize && { '--map-height': `${mapSize.height}px` }">
          <SitdPlaceMap :municipal="frame ? municipal ?? [] : []" :frame="frame ?? []" :places="places" :current="level === 'municipality' ? facts.id : undefined" :to="visit" @placed="(camera, element) => $emit('placed', camera, element, origin!)">
            <p v-if="mapFailed" role="alert" class="text-body">No se pudo cargar el mapa. <button type="button" class="min-h-11 font-semibold underline underline-offset-4" @click="$emit('retryMap')">Reintentar</button></p>
            <p v-else role="status" class="text-body">Cargando el mapa…</p>
            <ul v-if="mapFailed" class="mt-2 columns-2 gap-x-6"><li v-for="item in facts.municipalities" :key="item.id"><NuxtLink :to="visit(item.id)" class="inline-flex min-h-9 items-center text-[15px] underline underline-offset-4">{{ item.name }}</NuxtLink></li></ul>
          </SitdPlaceMap>
          <p v-if="mapNote" class="mt-3 text-sm leading-snug text-[#525862]">{{ mapNote }}</p>
        </div>
      </div>

      <SitdTopicRail class="rail" :topic="topic" :to="topicLink" />

      <div ref="data" class="data">
        <p class="sr-only" aria-live="polite">{{ topic.label }}, {{ facts.name }}</p>
        <SitdState v-if="topic.id === 'poblacion'" :ready="Boolean(place)" :status="status" what="la información de población" @retry="reload()"><SitdPopulation :population="population" :status="status" :place="place" /></SitdState>
        <SitdPlaceProjects v-else :facts="facts" :scope="scope" :status="scopeStatus" :to="visit" @retry="reloadScope()" />
        <p class="mt-4 text-sm leading-relaxed text-body">Superficie aproximada, calculada con los límites territoriales del SITD.</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.place {
  container-type: inline-size;
  background: #fff;
}

/* --edge: margen de content-container, medido sobre el ancho de la página. */
.columns {
  --edge: max(var(--page-gutter), 50cqw - var(--page-width) / 2);
}

.panel {
  position: relative;
  padding: 1.75rem var(--edge) 1.5rem;
}

.data {
  padding: 2.5rem var(--edge) 4rem;
  scroll-margin-top: calc(var(--sitd-header) + 52px + 64px);
}

@media (min-width: 64rem) {
  .columns {
    display: grid;
    grid-template-columns: 420px minmax(0, 1fr) 100px;
    min-height: calc(100dvh - var(--sitd-header) - 52px);
  }

  .panel {
    padding: 60px 15px 44px var(--edge);
  }

  /* Línea que separa el mapa de los datos. */
  .panel::after {
    content: "";
    position: absolute;
    inset: 44px 0 44px auto;
    width: 1px;
    background: #dcdfe5;
  }

  .rail {
    grid-column: 3;
    grid-row: 1;
    z-index: 10;
    padding-block: 36px 28px;
  }

  .data {
    grid-column: 2;
    grid-row: 1;
    max-width: calc(860px + 32px + 46px);
    padding: 2.5rem 46px 4rem 32px;
    scroll-margin-top: calc(var(--sitd-header) + 52px);
  }

  .map {
    position: sticky;
    /* Centrado bajo la cabecera, sin taparse con ella ni empezar más abajo que su lugar inicial (franja de 282 px y margen de 60). */
    --top: calc(var(--sitd-header) + 52px);
    top: clamp(var(--top) + 16px, (100dvh + var(--top) - var(--map-height, 640px)) / 2, var(--top) + 342px);
  }
}

@media (min-width: 80rem) {
  .columns {
    grid-template-columns: calc(var(--edge) + 520px) minmax(0, 1fr) 128px;
  }

  .data {
    max-width: calc(860px + 50px + 60px);
    padding-inline: 50px 60px;
  }
}

@media (min-width: 90rem) {
  .data {
    max-width: calc(860px + 50px + 72px);
    padding-right: 72px;
  }
}
</style>
