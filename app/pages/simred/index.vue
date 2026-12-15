<script setup lang="ts">
import { findTopic, simredTopics } from "~/data/simredTopics";
import type { SimredLevel } from "~/composables/useSimredData";
import type { Municipality, Territory } from "~/types/observatory";
import type { SimredCatalog, SimredContext, SimredLink, SimredPlace } from "~/types/simred";
import { regionShortName, titleCase } from "~/utils/simredFormat";

definePageMeta({
  layout: "observatorio",
  path: "/simred/:nivel(regiones|provincias|municipios)?/:id(\\d+)?",
  key: () => "observatorio-simred",
});

const slugs = { region: "regiones", province: "provincias", municipality: "municipios" } as const;
const levelBySlug: Record<string, Exclude<SimredLevel, "department">> = { regiones: "region", provincias: "province", municipios: "municipality" };
const route = useRoute();
const { data, status, refresh } = await useObservatoryCatalog();
const catalog = computed<SimredCatalog>(() => data.value ?? { regions: [], provinces: [], municipalities: [] });

const level = computed<SimredLevel>(() => levelBySlug[String(route.params.nivel ?? "")] ?? "department");
const territoryId = computed(() => level.value === "department" ? null : Number(route.params.id));
const topic = computed(() => findTopic(route.query.tema) ?? simredTopics[0]);
const isPortada = computed(() => level.value === "department" && !findTopic(route.query.tema));

function place(item: Territory | null | undefined, short: (name: string) => string = titleCase): SimredPlace | undefined {
  return item ? { id: item.id, name: short(item.name), color: item.color ?? "#777C83" } : undefined;
}

const context = computed<SimredContext | undefined>(() => {
  const { regions, provinces, municipalities } = catalog.value;
  const byRegion = (id: number) => municipalities.filter((item) => item.region_id === id);
  const provincesOf = (members: Municipality[]) => [...new Set(members.map((item) => item.province_id).filter((id): id is number => id !== null))]
    .map((id) => place(provinces.find((item) => item.id === id)))
    .filter((item): item is SimredPlace => Boolean(item))
    .sort((a, b) => a.name.localeCompare(b.name, "es-BO"));
  const id = territoryId.value;

  if (level.value === "department") {
    return {
      level: "department", id: null, filter: {}, memberIds: municipalities.map((item) => item.id),
      name: "La Paz", title: "La Paz", color: "#1D2532", members: municipalities, provinces: [],
    };
  }
  if (level.value === "region") {
    const region = place(regions.find((item) => item.id === id), regionShortName);
    if (!region) return;
    const members = byRegion(region.id);
    return {
      level: "region", id: region.id, filter: { region_id: region.id }, memberIds: members.map((item) => item.id),
      name: region.name, title: "Región " + region.name, color: region.color, region, members, provinces: provincesOf(members),
    };
  }
  if (level.value === "province") {
    const province = place(provinces.find((item) => item.id === id));
    if (!province) return;
    const members = municipalities.filter((item) => item.province_id === province.id);
    const regionIds = [...new Set(members.map((item) => item.region_id))];
    const region = regionIds.length === 1 && regionIds[0] !== null
      ? place(regions.find((item) => item.id === regionIds[0]), regionShortName) : undefined;
    return {
      level: "province", id: province.id, filter: { province_id: province.id }, memberIds: members.map((item) => item.id),
      regionId: region?.id, regionMemberIds: region ? byRegion(region.id).map((item) => item.id) : undefined,
      name: province.name, title: "Provincia " + province.name, color: region?.color ?? province.color,
      region, province, members, provinces: [],
    };
  }
  const municipality = municipalities.find((item) => item.id === id);
  if (!municipality) return;
  const region = place(regions.find((item) => item.id === municipality.region_id), regionShortName);
  const province = place(provinces.find((item) => item.id === municipality.province_id));
  return {
    level: "municipality", id: municipality.id, filter: { municipality_id: municipality.id }, memberIds: [municipality.id],
    regionId: region?.id, regionMemberIds: region ? byRegion(region.id).map((item) => item.id) : undefined,
    name: municipality.name, title: municipality.name, color: region?.color ?? "#777C83",
    region, province, municipality: place(municipality, (name) => name), members: [municipality], provinces: [],
  };
});

const notFound = computed(() => status.value === "success" && !context.value);
if (import.meta.server && notFound.value) setResponseStatus(404);

const link: SimredLink = (target, id = null, topicId = topic.value.id) => {
  const query = target === "department" || topicId !== "resumen" ? { tema: topicId } : {};
  return target === "department" || id === null ? { path: "/simred", query } : { path: `/simred/${slugs[target]}/${id}`, query };
};

const panelInput = computed(() => isPortada.value ? undefined : context.value);
const topicId = computed(() => topic.value.id);
const topicSectors = computed(() => topic.value.sectors);
const { data: panel, status: panelStatus, refresh: reloadPanel } = useSimredPanelData(panelInput, topicId, topicSectors);

const seoTitle = computed(() => {
  if (isPortada.value) return "SIMRED · Información territorial de La Paz";
  const where = context.value?.title ?? "La Paz";
  return topic.value.id === "resumen" ? where + " · SIMRED" : topic.value.label + " en " + where + " · SIMRED";
});
useSeoMeta({
  title: () => seoTitle.value,
  description: () => "Límites, inversión pública y datos por región, provincia y municipio del departamento de La Paz.",
});

function select(id: number): void {
  const ctx = context.value;
  if (!ctx) return;
  const target: SimredLevel = ctx.level === "department" ? "region" : "municipality";
  void navigateTo(link(target, id));
}
</script>

<template>
  <div class="simred min-w-0 bg-[#F7F6F1] text-heading">
    <div v-if="status === 'error'" class="content-container py-10">
      <h1 class="text-2xl font-semibold">SIMRED</h1>
      <p class="mt-2 text-sm text-body" role="alert">No se pudo consultar el catálogo territorial.</p>
      <button type="button" class="mt-3 min-h-10 font-semibold underline" @click="refresh()">Reintentar</button>
    </div>
    <p v-else-if="status !== 'success'" class="content-container py-10 text-sm text-body" role="status">Cargando el catálogo territorial…</p>
    <div v-else-if="notFound" class="content-container py-10">
      <h1 class="text-2xl font-semibold">Territorio no disponible</h1>
      <p class="mt-2 text-sm text-body">La selección no aparece en el catálogo público.</p>
      <NuxtLink to="/simred" class="mt-4 inline-block font-semibold underline">Volver a SIMRED</NuxtLink>
    </div>
    <SimredPortada v-else-if="isPortada && context" :catalog="catalog" :context="context" :link="link" @select="select" />
    <template v-else-if="context">
      <SimredNavigation class="lg:sticky lg:top-[73px] lg:z-[1100]" :context="context" :catalog="catalog" :topic="topic" :link="link" :panel="panel ?? undefined" />
      <div class="lg:grid lg:grid-cols-[41%_minmax(0,1fr)]">
        <div class="relative h-[46vh] min-h-[300px] border-b border-border-soft bg-[#E9EAEA] lg:sticky lg:top-[167px] lg:h-[calc(100vh-167px)] lg:min-h-[480px] lg:border-b-0 lg:border-r">
          <ClientOnly>
            <SimredTerritoryMap :context="context" :catalog="catalog" :topic="topic" :panel="panel ?? undefined" @select="select" />
            <template #fallback>
              <div class="flex h-full items-center justify-center text-sm text-body">Cargando el mapa…</div>
            </template>
          </ClientOnly>
        </div>
        <SimredPanel
          :context="context"
          :catalog="catalog"
          :topic="topic"
          :link="link"
          :panel="panel ?? undefined"
          :status="panelStatus"
          @retry="reloadPanel()"
        />
      </div>
    </template>
  </div>
</template>
