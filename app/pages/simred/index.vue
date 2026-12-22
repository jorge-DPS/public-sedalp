<script setup lang="ts">
import { simredTopics } from "~/data/simredTopics";
import type { SimredLevel } from "~/composables/useSimredData";
import type { Municipality, Territory } from "~/types/observatory";
import type { SimredCatalog, SimredContext, SimredLink, SimredPlace } from "~/types/simred";
import type { SitdChoice } from "~/components/sitd/SitdChooser.vue";
import { advanceBy, lightColor } from "~/utils/sitdStats";
import { count, regionShortName, titleCase } from "~/utils/simredFormat";

definePageMeta({
  layout: "observatorio",
  path: "/simred/:nivel(regiones|provincias|municipios)?/:id(\\d+)?",
  key: () => "observatorio-simred",
  // Al cambiar de territorio dentro del SITD se conserva la posición de la página.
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

const link: SimredLink = (target, id = null) =>
  target === "department" || id === null ? { path: "/simred" } : { path: `/simred/${slugs[target]}/${id}` };

const tabLinks = computed(() => {
  const ctx = context.value;
  return {
    department: link("department"),
    region: ctx?.region ? link("region", ctx.region.id) : { path: "/simred/regiones" },
    province: ctx?.province ? link("province", ctx.province.id) : { path: "/simred/provincias" },
    municipality: ctx?.municipality ? link("municipality", ctx.municipality.id) : { path: "/simred/municipios" },
  } satisfies Record<SimredLevel, ReturnType<SimredLink>>;
});

/* Datos de inversión: el departamento siempre (comparaciones, mapa y listas) y el territorio elegido. */
const { data: department, status: departmentStatus, refresh: reloadDepartment } = useSitdScope(computed(() => ({})), computed(() => "sitd:lp"));
const territoryFilter = computed(() => context.value && context.value.level !== "department" ? context.value.filter : undefined);
const territoryKey = computed(() => "sitd:" + (context.value?.level ?? "none") + ":" + (context.value?.id ?? "lp"));
const { data: scope, status: scopeStatus, refresh: reloadScope } = useSitdScope(territoryFilter, territoryKey);

const regionAdvance = computed(() => advanceBy(department.value?.projects ?? [], "regionIds", catalog.value.regions.map((item) => item.id)));
const mapLegend = [
  { label: "2 de 3 o más avanzan", color: lightColor.green },
  { label: "entre 40 % y 2 de 3", color: lightColor.amber },
  { label: "menos de 40 %", color: lightColor.red },
];
const regionFills = computed<Record<number, string> | undefined>(() => {
  if (!department.value) return undefined;
  return Object.fromEntries([...regionAdvance.value].map(([id, value]) => [id, value.light ? lightColor[value.light] : "#D3CFC2"]));
});

const choices = computed<SitdChoice[]>(() => {
  const ctx = context.value;
  if (!ctx || ctx.level === "department") return [];
  const { regions, provinces, municipalities } = catalog.value;
  const projects = department.value?.projects;
  const projectsOf = (key: "regionIds" | "provinceIds" | "municipalityIds", id: number) =>
    projects ? " · " + count(projects.filter((project) => project[key].includes(id)).length) + " proyectos" : "";
  const regionColor = (id: number | null) => regions.find((item) => item.id === id)?.color ?? "#777C83";
  if (ctx.level === "region") {
    return regions.map((item) => ({
      id: item.id, name: regionShortName(item.name), color: item.color ?? "#777C83", active: item.id === ctx.id, to: link("region", item.id),
      detail: count(municipalities.filter((m) => m.region_id === item.id).length) + " municipios" + projectsOf("regionIds", item.id),
    })).sort(byName);
  }
  if (ctx.level === "province") {
    return provinces.map((item) => {
      const members = municipalities.filter((m) => m.province_id === item.id);
      return {
        id: item.id, name: titleCase(item.name), color: regionColor(members[0]?.region_id ?? null), active: item.id === ctx.id, to: link("province", item.id),
        detail: count(members.length) + " municipios" + projectsOf("provinceIds", item.id),
      };
    }).sort(byName);
  }
  const siblings = municipalities.filter((m) => ctx.province ? m.province_id === ctx.province.id : m.region_id === ctx.region?.id);
  return siblings.map((item) => ({
    id: item.id, name: item.name, color: regionColor(item.region_id), active: item.id === ctx.id, to: link("municipality", item.id),
    detail: projects ? count(projects.filter((project) => project.municipalityIds.includes(item.id)).length) + " proyectos" : "",
  })).sort(byName);
});
const chooserTitle = computed(() => ({
  department: "",
  region: "Elija una región",
  province: "Elija una provincia",
  municipality: context.value?.province ? "Municipios de " + context.value.province.name : "Elija un municipio",
})[context.value?.level ?? "department"]);

/** Todos los municipios, agrupados por provincia, para saltar a cualquiera. */
const municipalityGroups = computed(() => catalog.value.provinces.map((province) => ({
  id: province.id,
  name: titleCase(province.name),
  items: catalog.value.municipalities.filter((item) => item.province_id === province.id).sort(byName),
})).filter((group) => group.items.length).sort(byName));
function jump(event: Event): void {
  const id = Number((event.target as HTMLSelectElement).value);
  if (id) void navigateTo(link("municipality", id));
}

const seoTitle = computed(() => {
  const ctx = context.value;
  return !ctx || ctx.level === "department" ? "SITD · Información territorial de La Paz" : ctx.title + " · SITD";
});
useSeoMeta({
  title: () => seoTitle.value,
  description: () => "Proyectos, inversión pública y avance por región, provincia y municipio del departamento de La Paz.",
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
    <SitdHero :regions="catalog.regions.length || 7" :provinces="catalog.provinces.length || 20" :municipalities="catalog.municipalities.length || 87" />

    <div v-if="status === 'error'" class="mx-auto w-full max-w-[1920px] px-4 sm:px-6 lg:px-8 py-10">
      <p class="text-sm text-body" role="alert">No se pudo consultar el catálogo territorial.</p>
      <button type="button" class="mt-3 min-h-10 font-semibold underline" @click="refresh()">Reintentar</button>
    </div>
    <p v-else-if="status !== 'success'" class="mx-auto w-full max-w-[1920px] px-4 sm:px-6 lg:px-8 py-10 text-sm text-body" role="status">Cargando el catálogo territorial…</p>
    <div v-else-if="notFound" class="mx-auto w-full max-w-[1920px] px-4 sm:px-6 lg:px-8 py-10">
      <h2 class="text-2xl font-semibold">Territorio no disponible</h2>
      <p class="mt-2 text-sm text-body">La selección no aparece en el catálogo público.</p>
      <NuxtLink to="/simred" class="mt-4 inline-block font-semibold underline">Volver al departamento</NuxtLink>
    </div>
    <div v-else-if="context" :class="['mx-auto grid w-full max-w-[1920px] gap-8 px-4 pb-16 pt-8 sm:px-6 lg:gap-10 lg:px-8 lg:pt-10', context.level === 'department' ? 'lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]' : 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] 2xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]']">
      <aside :class="['grid min-w-0 gap-5 lg:sticky lg:top-[88px] lg:self-start', context.level !== 'department' ? 'xl:grid-cols-[13.5rem_minmax(0,1fr)]' : '']">
        <SitdChooser
          v-if="context.level !== 'department'"
          :title="chooserTitle"
          :items="choices"
          class="min-w-0 xl:max-h-[calc(100vh-150px)] xl:overflow-y-auto xl:pr-1"
        />
        <div class="min-w-0">
        <div class="relative h-[52vh] min-h-[320px] bg-[#E9EAEA] lg:h-[calc(100vh-150px)] lg:max-h-[820px]">
          <ClientOnly>
            <SimredTerritoryMap :context="context" :catalog="catalog" :topic="simredTopics[0]" :fills="context.level === 'department' ? regionFills : undefined" bare @select="select" />
            <template #fallback>
              <div class="flex h-full items-center justify-center text-sm text-body">Cargando el mapa…</div>
            </template>
          </ClientOnly>
        </div>
        <div class="mt-3 text-[12.5px] leading-snug text-[#3E444D]">
          <ul v-if="context.level === 'department'" class="flex flex-wrap gap-x-4 gap-y-1" aria-label="Semáforo de avance por región">
            <li v-for="item in mapLegend" :key="item.label" class="flex items-center gap-1.5"><span class="size-3" :style="{ background: item.color }" aria-hidden="true" />{{ item.label }}</li>
          </ul>
          <p class="mt-1.5">
            <template v-if="context.level === 'department'">Cada región toma el color de la parte de sus proyectos en ejecución o concluidos. Clic en una región para entrar.</template>
            <template v-else-if="context.level === 'region'"><b class="font-semibold text-heading">{{ context.name }}</b> y sus {{ context.members.length }} municipios. Clic en un municipio para ver su ficha.</template>
            <template v-else><b class="font-semibold text-heading">{{ context.title }}</b>, resaltado dentro de su región.</template>
          </p>
        </div>
        </div>
      </aside>

      <div class="min-w-0">
        <SitdTabs :level="context.level" :links="tabLinks" />
        <label v-if="context.level === 'municipality'" class="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#3E444D]">
          Ir a otro municipio
          <select class="min-h-10 min-w-0 max-w-full flex-1 border border-[#CFCCC0] bg-white px-2 text-[14px] text-heading sm:max-w-[20rem]" :value="context.id ?? ''" @change="jump">
            <optgroup v-for="group in municipalityGroups" :key="group.id" :label="'Provincia ' + group.name">
              <option v-for="item in group.items" :key="item.id" :value="item.id">{{ item.name }}</option>
            </optgroup>
          </select>
        </label>

        <template v-if="context.level === 'department'">
          <div v-if="departmentStatus === 'error'" class="mt-6 border-l-2 border-brand-copper pl-4" role="alert">
            <p class="text-[14px] text-body">No se pudo consultar la cartera de inversión.</p>
            <button type="button" class="mt-2 min-h-10 text-[14px] font-semibold underline" @click="reloadDepartment()">Reintentar</button>
          </div>
          <p v-else-if="!department" class="mt-6 text-[13px] text-body" role="status">Cargando datos…</p>
          <SitdDepartment v-else :scope="department" :catalog="catalog" :link="link" />
        </template>
        <SitdTerritory
          v-else
          :context="context"
          :catalog="catalog"
          :link="link"
          :scope="scope"
          :department="department"
          :status="scopeStatus"
          @retry="reloadScope()"
        />

        <p class="mt-14 flex flex-wrap gap-x-7 gap-y-2 border-t border-brand-navy pt-4 text-[12.5px] text-[#5E636B]">
          <b class="text-heading">Fuentes</b>
          <span>GADLP · POA 2027</span>
          <span>ABC · Agenda de proyectos, mayo 2026</span>
          <span>SEDALP · límites territoriales</span>
        </p>
      </div>
    </div>
  </div>
</template>
