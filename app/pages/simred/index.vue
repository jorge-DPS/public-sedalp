<script setup lang="ts">
import { simredTopics } from "~/data/simredTopics";
import type { SimredLevel } from "~/composables/useSimredData";
import type { Municipality, Territory } from "~/types/observatory";
import type { SimredCatalog, SimredContext, SimredLink, SimredPlace } from "~/types/simred";
import type { SitdChoice } from "~/components/sitd/SitdChooser.vue";
import type { SitdTopicTab } from "~/components/sitd/SitdTabs.vue";
import { DEFAULT_TOPIC, advanceBy, colorOf, grayColor, lightColor, projectsOf, sitdTopics } from "~/utils/sitdStats";
import { greenScale, percent, regionShortName, titleCase } from "~/utils/simredFormat";

definePageMeta({
  layout: "observatorio",
  path: "/simred/:nivel(regiones|provincias|municipios)?/:id(\\d+)?",
  key: () => "observatorio-simred",
  // Al cambiar de territorio o de tema dentro del SITD se conserva la posición de la página.
  scrollToTop: (to, from) => !from.path.startsWith("/simred"),
});

const slugs = { region: "regiones", province: "provincias", municipality: "municipios" } as const;
const levelBySlug: Record<string, Exclude<SimredLevel, "department">> = { regiones: "region", provincias: "province", municipios: "municipality" };
const route = useRoute();
const { data, status, refresh } = await useObservatoryCatalog();
const catalog = computed<SimredCatalog>(() => data.value ?? { regions: [], provinces: [], municipalities: [] });

const level = computed<SimredLevel>(() => levelBySlug[String(route.params.nivel ?? "")] ?? "department");
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "es-BO");
/** Sin identificador en la URL se abre el primer territorio del nivel, por nombre. */
const firstOf = (list: readonly { id: number; name: string }[]) => [...list].sort(byName)[0]?.id ?? null;
const territoryId = computed(() => {
  if (level.value === "department") return null;
  const id = Number(route.params.id);
  if (Number.isInteger(id) && id > 0) return id;
  const { regions, provinces, municipalities } = catalog.value;
  return firstOf(level.value === "region" ? regions.map((item) => ({ id: item.id, name: regionShortName(item.name) })) : level.value === "province" ? provinces : municipalities);
});

function place(item: Territory | null | undefined, short: (name: string) => string = titleCase): SimredPlace | undefined {
  return item ? { id: item.id, name: short(item.name), color: item.color ?? "#777C83" } : undefined;
}

const context = computed<SimredContext | undefined>(() => {
  const { regions, provinces, municipalities } = catalog.value;
  const byRegion = (id: number) => municipalities.filter((item) => item.region_id === id);
  const provincesOf = (members: Municipality[]) => [...new Set(members.map((item) => item.province_id).filter((id): id is number => id !== null))]
    .map((id) => place(provinces.find((item) => item.id === id)))
    .filter((item): item is SimredPlace => Boolean(item))
    .sort(byName);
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

/* Datos: el departamento siempre (mapa, listas y comparaciones) y el territorio elegido. */
const { data: department, status: departmentStatus, refresh: reloadDepartment } = useSitdScope(computed(() => ({})), computed(() => "sitd:lp"));
const territoryFilter = computed(() => context.value && context.value.level !== "department" ? context.value.filter : undefined);
const territoryKey = computed(() => "sitd:" + (context.value?.level ?? "none") + ":" + (context.value?.id ?? "lp"));
const { data: territory, status: territoryStatus, refresh: reloadTerritory } = useSitdScope(territoryFilter, territoryKey);
const isDepartment = computed(() => context.value?.level === "department");
const scope = computed(() => isDepartment.value ? department.value : territory.value);
const scopeStatus = computed(() => isDepartment.value ? departmentStatus.value : territoryStatus.value);
const reload = () => isDepartment.value ? reloadDepartment() : reloadTerritory();

/* Tema: se conserva al cambiar de nivel o de territorio (?tema=). */
const topicId = computed(() => {
  const value = String(route.query.tema ?? "");
  const found = sitdTopics.find((item) => item.id === value && !item.pending);
  return found?.id ?? DEFAULT_TOPIC;
});
const topic = computed(() => sitdTopics.find((item) => item.id === topicId.value) ?? sitdTopics[0]!);
const whole = computed(() => topicId.value === DEFAULT_TOPIC);
const query = (tema: string) => tema === DEFAULT_TOPIC ? undefined : { tema };

const link: SimredLink = (target, id = null, tema = topicId.value) =>
  target === "department" || id === null ? { path: target === "department" ? "/simred" : "/simred/" + slugs[target], query: query(tema) } : { path: `/simred/${slugs[target]}/${id}`, query: query(tema) };

const tabLinks = computed(() => {
  const ctx = context.value;
  return {
    department: link("department"),
    region: link("region", ctx?.region?.id ?? null),
    province: link("province", ctx?.province?.id ?? null),
    municipality: link("municipality", ctx?.municipality?.id ?? null),
  } satisfies Record<SimredLevel, ReturnType<SimredLink>>;
});

/** Un tema se puede abrir si tiene obras en el territorio y su indicador no está pendiente. */
const topicTabs = computed<SitdTopicTab[]>(() => sitdTopics.map((item) => {
  const available = item.id === DEFAULT_TOPIC || (!item.pending && (!scope.value || projectsOf(scope.value.projects, item).length > 0));
  return { id: item.id, label: item.label, to: available ? link(context.value?.level ?? "department", context.value?.id ?? null, item.id) : undefined };
}));

/* Mapa: semáforo por región en el departamento; en un tema, verdes según su inversión. */
const topicProjects = computed(() => projectsOf(department.value?.projects ?? [], topic.value));
const regionFills = computed<Record<number, string> | undefined>(() => {
  if (!department.value || !whole.value) return undefined;
  const values = advanceBy(department.value.projects, "regionIds", catalog.value.regions.map((item) => item.id));
  return Object.fromEntries([...values].map(([id, value]) => [id, colorOf(value.light)]));
});
const mapCosts = computed<Record<number, number> | undefined>(() => {
  if (whole.value || !department.value || !context.value) return undefined;
  const key = context.value.level === "department" ? "regionIds" : "municipalityIds";
  const ids = context.value.level === "department" ? catalog.value.regions.map((item) => item.id) : catalog.value.municipalities.map((item) => item.id);
  return Object.fromEntries([...advanceBy(topicProjects.value, key, ids)].map(([id, value]) => [id, value.cost]));
});
const mapLegend = computed(() => whole.value
  ? [
      { label: "la mayoría de sus obras avanza", color: lightColor.green, round: true },
      { label: "avanza a medias", color: lightColor.amber, round: true },
      { label: "la mayoría está atrasada", color: lightColor.red, round: true },
    ]
  : [
      { label: "menos inversión", color: greenScale[0], round: false },
      { label: "más inversión en " + topic.value.phrase, color: greenScale[3], round: false },
    ]);
const howTo = [
  { label: "la mayoría avanza", color: lightColor.green },
  { label: "avanza a medias", color: lightColor.amber },
  { label: "la mayoría está atrasada", color: lightColor.red },
  { label: "sin datos", color: grayColor },
];

/* Lista fija junto al mapa: regiones o provincias con su semáforo. */
const choices = computed<SitdChoice[]>(() => {
  const ctx = context.value;
  if (!ctx || (ctx.level !== "region" && ctx.level !== "province")) return [];
  const projects = topicProjects.value;
  if (ctx.level === "region") {
    const values = advanceBy(projects, "regionIds", catalog.value.regions.map((item) => item.id));
    return catalog.value.regions.map((item) => {
      const value = values.get(item.id);
      return {
        id: item.id, name: regionShortName(item.name), active: item.id === ctx.id, to: link("region", item.id),
        color: colorOf(value?.light), detail: department.value ? (value?.total ? percent(value.advancing, value.total) + " %" : "—") : "",
        order: value?.total ? value.advancing / value.total : -1,
      };
    }).sort((a, b) => b.order - a.order || byName(a, b));
  }
  const values = advanceBy(projects, "provinceIds", catalog.value.provinces.map((item) => item.id));
  return catalog.value.provinces.map((item) => {
    const value = values.get(item.id);
    return {
      id: item.id, name: titleCase(item.name), active: item.id === ctx.id, to: link("province", item.id),
      color: colorOf(value?.light), detail: department.value ? (value?.total ? percent(value.advancing, value.total) + " %" : "—") : "",
    };
  }).sort(byName);
});
const chooserTitle = computed(() => context.value?.level === "province" ? "Elija una provincia" : "Elija una región");

const seoTitle = computed(() => {
  const ctx = context.value;
  return !ctx || ctx.level === "department" ? "SITD · Información territorial de La Paz" : ctx.title + " · SITD";
});
useSeoMeta({
  title: () => seoTitle.value,
  description: () => "Qué obras se hacen en cada región, provincia y municipio de La Paz, cuánto dinero se invierte y cómo avanzan.",
});

function select(id: number): void {
  const ctx = context.value;
  if (!ctx) return;
  void navigateTo(link(ctx.level === "department" ? "region" : "municipality", id));
}
</script>

<template>
  <div class="simred min-w-0 bg-[#F1F2F2] text-[#1D2532]">
    <SitdHero :regions="catalog.regions.length || 7" :provinces="catalog.provinces.length || 20" :municipalities="catalog.municipalities.length || 87" />

    <div class="mx-auto w-full max-w-[1920px] px-4 sm:px-6 lg:px-8">
      <p class="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-b border-[#D5D7D9] py-4 text-[14px] text-[#3E444D]">
        <span><b class="font-semibold text-[#1D2532]">Cómo leer:</b>&nbsp;&nbsp;elija un territorio en el mapa o en las pestañas, y un tema arriba. Colores:</span>
        <span v-for="item in howTo" :key="item.label" class="flex items-center gap-2">
          <span class="size-2.5 rounded-full" :style="{ background: item.color }" aria-hidden="true" />{{ item.label }}
        </span>
      </p>

      <div v-if="status === 'error'" class="py-10">
        <p class="text-[15px] text-[#3E444D]" role="alert">No se pudo consultar el catálogo territorial.</p>
        <button type="button" class="mt-3 min-h-10 font-semibold underline" @click="refresh()">Reintentar</button>
      </div>
      <p v-else-if="status !== 'success'" class="py-10 text-[15px] text-[#3E444D]" role="status">Cargando el catálogo territorial…</p>
      <div v-else-if="notFound" class="py-10">
        <h2 class="text-2xl font-semibold">Territorio no disponible</h2>
        <p class="mt-2 text-[15px] text-[#3E444D]">La selección no aparece en el catálogo público.</p>
        <NuxtLink to="/simred" class="mt-4 inline-block font-semibold underline">Volver al departamento</NuxtLink>
      </div>
      <div
        v-else-if="context"
        :class="[
          'grid gap-8 pb-16 pt-8 lg:gap-12 lg:pt-11',
          choices.length ? 'lg:grid-cols-[minmax(0,6fr)_minmax(0,7fr)]' : 'lg:grid-cols-[minmax(0,9fr)_minmax(0,14fr)]',
        ]"
      >
        <aside :class="['grid min-w-0 gap-6 lg:sticky lg:top-[96px] lg:self-start', choices.length ? 'xl:grid-cols-[15rem_minmax(0,1fr)]' : '']">
          <SitdChooser v-if="choices.length" :title="chooserTitle" :items="choices" class="min-w-0 xl:max-h-[calc(100vh-140px)] xl:overflow-y-auto" />
          <div class="min-w-0">
            <div class="relative h-[52vh] min-h-[320px] bg-[#E9EAEA] lg:h-[calc(100vh-170px)] lg:max-h-[880px]">
              <ClientOnly>
                <SimredTerritoryMap
                  :context="context"
                  :catalog="catalog"
                  :topic="simredTopics[0]"
                  :fills="context.level === 'department' ? regionFills : undefined"
                  :costs="mapCosts"
                  @select="select"
                />
                <template #fallback>
                  <div class="flex h-full items-center justify-center text-[14px] text-[#3E444D]">Cargando el mapa…</div>
                </template>
              </ClientOnly>
            </div>
            <ul class="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-[13.5px] text-[#3E444D]" :aria-label="whole ? 'Colores del mapa: avance de las obras' : 'Colores del mapa: inversión del tema'">
              <li v-for="item in mapLegend" :key="item.label" class="flex items-center gap-2">
                <span :class="['size-3', item.round ? 'rounded-full' : '']" :style="{ background: item.color }" aria-hidden="true" />{{ item.label }}
              </li>
            </ul>
          </div>
        </aside>

        <div class="min-w-0">
          <SitdTabs :level="context.level" :links="tabLinks" :topics="topicTabs" :topic="topicId" />
          <SitdPanel
            :context="context"
            :catalog="catalog"
            :link="link"
            :topic="topic"
            :scope="scope"
            :department="department"
            :status="scopeStatus"
            @retry="reload()"
          />
        </div>
      </div>

      <p class="flex flex-wrap gap-x-8 gap-y-2 border-t border-[#D5D7D9] py-6 text-[14px] text-[#5E636B]">
        <b class="font-semibold text-[#1D2532]">Fuentes</b>
        <span>Gobernación · POA 2027</span>
        <span>ABC · Agenda de proyectos, mayo 2026</span>
        <span>SEDALP · límites territoriales</span>
        <span>INE · Censo 2024 (por incorporar)</span>
      </p>
    </div>
  </div>
</template>
