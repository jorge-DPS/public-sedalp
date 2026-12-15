<script setup lang="ts">
import { simredTopics, topicStatusColor, type SimredTopic } from "~/data/simredTopics";
import type { SimredLevel, SimredPanelData } from "~/composables/useSimredData";
import { levelLabel, type SimredCatalog, type SimredContext, type SimredLink } from "~/types/simred";
import type { SimredMenuItem } from "~/components/simred/SimredMenu.vue";
import { count, initials, mmBs, regionShortName, titleCase } from "~/utils/simredFormat";

const props = defineProps<{
  context: SimredContext;
  catalog: SimredCatalog;
  topic: SimredTopic;
  link: SimredLink;
  panel?: SimredPanelData;
}>();

const levels: SimredLevel[] = ["department", "region", "province", "municipality"];
const depth = computed(() => levels.indexOf(props.context.level));
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "es-BO");

const regions = computed(() => props.catalog.regions.map((item) => ({ id: item.id, name: regionShortName(item.name) })).sort(byName));
const provincesAll = computed(() => props.catalog.provinces.map((item) => ({ id: item.id, name: titleCase(item.name) })).sort(byName));

/** Provincias dentro del territorio actual (o de la región de referencia). */
const scopedProvinces = computed(() => {
  const { level, region, provinces } = props.context;
  if (level === "region") return provinces;
  if (region) {
    const ids = new Set(props.catalog.municipalities.filter((item) => item.region_id === region.id).map((item) => item.province_id));
    return provincesAll.value.filter((item) => ids.has(item.id));
  }
  return provincesAll.value;
});

/** Municipios para elegir: los del territorio, o los hermanos del municipio. */
const scopedMunicipalities = computed(() => {
  const ctx = props.context;
  const all = props.catalog.municipalities;
  const list = ctx.level === "municipality"
    ? all.filter((item) => ctx.province ? item.province_id === ctx.province.id : item.region_id === ctx.region?.id)
    : ctx.members;
  return [...list].map((item) => ({ id: item.id, name: item.name })).sort(byName);
});

function items(level: Exclude<SimredLevel, "department">, list: readonly { id: number; name: string }[]): SimredMenuItem[] {
  const current = props.context[level]?.id ?? (props.context.level === level ? props.context.id : undefined);
  return list.map((item) => ({ key: item.id, label: item.name, to: props.link(level, item.id), active: item.id === current }));
}

const crumbs = computed(() => {
  const ctx = props.context;
  const list: { key: string; label: string; to: ReturnType<SimredLink>; current: boolean; menu: SimredMenuItem[] }[] = [{
    key: "department",
    label: "La Paz",
    to: props.link("department"),
    current: ctx.level === "department",
    menu: [{ key: "portada", label: "Portada de SIMRED", to: "/simred" }, { key: "h", label: "Regiones", heading: true }, ...items("region", regions.value)],
  }];
  if (ctx.region) {
    list.push({ key: "region", label: ctx.level === "region" ? "Región " + ctx.region.name : ctx.region.name, to: props.link("region", ctx.region.id), current: ctx.level === "region", menu: items("region", regions.value) });
  }
  if (ctx.province) {
    list.push({ key: "province", label: "Provincia " + ctx.province.name, to: props.link("province", ctx.province.id), current: ctx.level === "province", menu: items("province", scopedProvinces.value) });
  }
  if (ctx.municipality) {
    list.push({ key: "municipality", label: ctx.municipality.name, to: props.link("municipality", ctx.municipality.id), current: true, menu: items("municipality", scopedMunicipalities.value) });
  }
  return list;
});

/** Selector de nivel: subir lleva al padre; bajar abre la lista de ese nivel dentro del territorio. */
const levelSwitch = computed(() => levels.map((level, index) => {
  const ctx = props.context;
  let to: ReturnType<SimredLink> | undefined;
  let menu: SimredMenuItem[] = [];
  if (index < depth.value) {
    if (level === "department") to = props.link("department");
    else if (level === "region" && ctx.region) to = props.link("region", ctx.region.id);
    else if (level === "province" && ctx.province) to = props.link("province", ctx.province.id);
  } else if (index > depth.value) {
    if (level === "region") menu = items("region", regions.value);
    if (level === "province") menu = items("province", ctx.level === "department" ? provincesAll.value : scopedProvinces.value);
    if (level === "municipality") menu = items("municipality", scopedMunicipalities.value);
  }
  return { level, label: levelLabel[level], current: index === depth.value, to, menu };
}));

/** Cifra de cada temática en el territorio, para el índice móvil. */
function topicDetail(topic: SimredTopic): string {
  const base = props.panel?.base;
  if (topic.id === "resumen") return "Panorama general";
  if (topic.id === "poblacion") return "Sin datos aún";
  if (topic.id === "presupuesto") return "POA publicados";
  if (!base) return "";
  if (topic.id === "proyectos") return count(base.aggregate.count) + " proy.";
  const rows = base.sectors.filter((row) => row.topic === topic.id);
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (!total) return "Sin proyectos";
  return mmBs(rows.reduce((sum, row) => sum + row.cost, 0)) + " MM Bs · " + count(total) + " proy.";
}

const topicItems = computed<SimredMenuItem[]>(() => simredTopics.map((topic) => ({
  key: topic.id,
  label: topic.label,
  dot: topicStatusColor[topic.status],
  detail: topicDetail(topic),
  active: topic.id === props.topic.id,
  to: topicLink(topic.id),
})));

function topicLink(id: string) {
  const ctx = props.context;
  return props.link(ctx.level, ctx.id, id);
}

const territoryItems = computed<SimredMenuItem[]>(() => {
  const ctx = props.context;
  const list: SimredMenuItem[] = [];
  if (ctx.level === "department") list.push({ key: "h-r", label: "Regiones", heading: true }, ...items("region", regions.value));
  if (ctx.level === "region") {
    if (ctx.provinces.length) list.push({ key: "h-p", label: "Provincias", heading: true }, ...items("province", ctx.provinces));
    list.push({ key: "h-m", label: "Municipios", heading: true }, ...items("municipality", scopedMunicipalities.value));
  }
  if (ctx.level === "province" || ctx.level === "municipality") {
    list.push({ key: "h-m", label: ctx.level === "province" ? "Municipios" : "Otros municipios de la provincia", heading: true }, ...items("municipality", scopedMunicipalities.value));
  }
  return list;
});

const parentLink = computed(() => {
  const ctx = props.context;
  if (ctx.level === "municipality" && ctx.region) return { to: props.link("region", ctx.region.id), label: "Subir a la región" };
  if (ctx.level === "province" && ctx.region) return { to: props.link("region", ctx.region.id), label: "Subir a la región" };
  if (ctx.level !== "department") return { to: props.link("department"), label: "Subir al departamento" };
  return { to: "/simred", label: "Portada" };
});

const sentenceContext = computed(() => {
  const ctx = props.context;
  if (ctx.level === "municipality") return ["municipio", ctx.province && "de la provincia " + ctx.province.name, ctx.region && "región " + ctx.region.name].filter(Boolean).join(", ");
  if (ctx.level === "province") return ctx.region ? "provincia de la región " + ctx.region.name : "provincia";
  if (ctx.level === "region") return "región del departamento";
  return "departamento";
});

const mark = computed(() => props.context.region ? initials(props.context.region.name) : undefined);
</script>

<template>
  <div class="border-b border-border-soft bg-white">
    <!-- Escritorio: ruta + nivel -->
    <div class="hidden min-h-[46px] items-center gap-3 border-b border-border-soft bg-brand-cream px-6 text-[13px] text-[#5E636B] lg:flex xl:px-10">
      <span v-if="mark" class="flex size-[26px] shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white" :style="{ background: context.color }" aria-hidden="true">{{ mark }}</span>
      <nav aria-label="Ruta territorial" class="flex min-w-0 flex-wrap items-center gap-x-2">
        <template v-for="(crumb, index) in crumbs" :key="crumb.key">
          <span v-if="index > 0" class="px-1 text-[#A3A29B]" aria-hidden="true">/</span>
          <span class="inline-flex items-center gap-1">
            <NuxtLink :to="crumb.to" :aria-current="crumb.current ? 'page' : undefined" :class="crumb.current ? 'font-semibold text-heading' : 'hover:text-heading hover:underline'">{{ crumb.label }}</NuxtLink>
            <SimredMenu :label="'Otros territorios de ' + crumb.label" :items="crumb.menu" trigger-class="px-1 py-1">
              <span class="sr-only">Cambiar {{ crumb.label }}</span>
            </SimredMenu>
          </span>
        </template>
      </nav>
      <nav aria-label="Nivel territorial" class="ml-auto flex items-center gap-5">
        <template v-for="entry in levelSwitch" :key="entry.level">
          <span v-if="entry.current" class="font-semibold text-heading underline decoration-brand-copper decoration-2 underline-offset-[6px]" aria-current="true">{{ entry.label }}</span>
          <NuxtLink v-else-if="entry.to" :to="entry.to" class="hover:text-heading">{{ entry.label }}</NuxtLink>
          <SimredMenu v-else-if="entry.menu.length" :label="entry.label" :items="entry.menu" align="right" trigger-class="hover:text-heading">{{ entry.label }}</SimredMenu>
          <span v-else class="text-[#A3A29B]">{{ entry.label }}</span>
        </template>
      </nav>
    </div>

    <!-- Escritorio: pestañas de temática -->
    <nav aria-label="Temáticas" class="hidden items-stretch lg:flex">
      <span class="flex shrink-0 items-center pl-6 pr-4 text-[12px] font-semibold uppercase tracking-[0.14em] text-[#6E5A2C] xl:pl-10">Temática</span>
      <div class="flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:thin]">
        <NuxtLink
          v-for="item in simredTopics"
          :key="item.id"
          :to="topicLink(item.id)"
          :aria-current="item.id === topic.id ? 'page' : undefined"
          :class="[
            'flex shrink-0 items-center gap-2 whitespace-nowrap border-b-[3px] px-3 py-3 text-[13px] xl:px-4',
            item.id === topic.id ? 'border-[#2F5E45] font-semibold text-heading' : 'border-transparent text-[#3E444D] hover:text-heading',
          ]"
        >
          <span class="size-2 rounded-full" :style="{ background: topicStatusColor[item.status] }" aria-hidden="true" />
          {{ item.label }}
        </NuxtLink>
      </div>
    </nav>

    <!-- Celular: selector en frase -->
    <div class="relative flex flex-wrap items-center gap-x-2 gap-y-1 bg-brand-cream px-4 py-3 text-[15px] lg:hidden">
      <span v-if="mark" class="flex size-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white" :style="{ background: context.color }" aria-hidden="true">{{ mark }}</span>
      <span class="text-body">Ver</span>
      <SimredMenu :label="topic.label" :items="topicItems" wide trigger-class="border-b-2 border-[#2F5E45] pb-0.5 font-semibold text-heading">{{ topic.label }}</SimredMenu>
      <span class="text-body">en</span>
      <SimredMenu :label="context.name" :items="territoryItems" wide align="right" trigger-class="border-b-2 border-brand-copper pb-0.5 font-semibold text-heading">{{ context.name }}</SimredMenu>
      <p class="w-full text-[12px] text-body">
        {{ sentenceContext }} ·
        <NuxtLink :to="parentLink.to" class="font-medium text-[#6E5A2C] underline-offset-2 hover:underline">↑ {{ parentLink.label }}</NuxtLink>
      </p>
    </div>
  </div>
</template>
