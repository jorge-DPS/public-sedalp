<script setup lang="ts">
import type { SitdProject, SitdScope } from "~/composables/useSitdData";
import type { SitdFigure } from "~/components/sitd/SitdFigures.vue";
import type { SitdAdvanceRow } from "~/components/sitd/SitdAdvanceTable.vue";
import type { SimredCatalog, SimredLink } from "~/types/simred";
import { advanceBy, lightColor, share, topicAdvance } from "~/utils/sitdStats";
import { advanceLight, count, mmBs, percent, regionShortName } from "~/utils/simredFormat";

const props = defineProps<{ scope: SitdScope; catalog: SimredCatalog; link: SimredLink }>();

const institutionName = (code: string) => code === "GADLP" ? "la Gobernación" : code === "ABC" ? "la ABC" : code;
const advancing = computed(() => props.scope.statuses.filter((row) => row.light === "green").reduce((sum, row) => sum + row.count, 0));
const stalled = computed(() => props.scope.statuses.filter((row) => row.light === "red").reduce((sum, row) => sum + row.count, 0));
const light = computed(() => advanceLight(advancing.value, props.scope.count));

const figures = computed<SitdFigure[]>(() => [
  {
    key: "proyectos", label: "Proyectos", value: count(props.scope.count),
    detail: "publicados: " + props.scope.institutions.map((item) => count(item.count) + " de " + institutionName(item.code)).join(" y "),
  },
  { key: "inversion", label: "Inversión", value: mmBs(props.scope.cost), detail: "millones de bolivianos (MM Bs)" },
  {
    key: "avanzan", label: "Avanzan", value: percent(advancing.value, props.scope.count) + " %",
    color: light.value ? lightColor[light.value] : undefined,
    detail: count(advancing.value) + " proyectos en ejecución o concluidos; la meta es 2 de cada 3",
  },
  { key: "paralizados", label: "Paralizados", value: count(stalled.value), detail: "proyectos paralizados o retrasados" },
]);

const topics = computed(() => topicAdvance(props.scope.projects));

const regionNames = computed(() => new Map(props.catalog.regions.map((item) => [item.id, regionShortName(item.name)])));
const regionRows = computed<SitdAdvanceRow[]>(() => {
  const values = advanceBy(props.scope.projects, "regionIds", props.catalog.regions.map((item) => item.id));
  return props.catalog.regions.map((region) => ({
    id: region.id,
    name: regionShortName(region.name),
    color: region.color ?? "#777C83",
    advance: values.get(region.id) ?? { total: 0, advancing: 0, stalled: 0, cost: 0 },
    to: props.link("region", region.id),
  })).sort((a, b) => b.advance.cost - a.advance.cost);
});

const institutionMax = computed(() => Math.max(1, ...props.scope.institutions.map((item) => item.cost)));
const institutionLabel = (code: string, name: string) => code === "GADLP" ? "Gobernación (GADLP)" : code === "ABC" ? "ABC" : name;

const place = (project: SitdProject) => project.regionIds.map((id) => regionNames.value.get(id)).filter(Boolean).join(", ") || "Sin región";

const callout = computed(() => {
  const top = props.scope.institutions[0];
  const topTopic = [...topics.value].sort((a, b) => b.cost - a.cost)[0];
  const total = props.scope.cost;
  if (!top || !topTopic) return undefined;
  const restTopics = topics.value.filter((row) => row.id !== topTopic.id);
  const restCost = restTopics.reduce((sum, row) => sum + row.cost, 0);
  const restCount = restTopics.reduce((sum, row) => sum + row.total, 0);
  const concentrated = share(top.cost, total) >= 0.7;
  return {
    title: concentrated ? "La inversión está concentrada" : "Cómo se reparte la inversión",
    paragraphs: [
      `${percent(top.cost, total)} % de la inversión la ejecuta ${institutionName(top.code)}, y ${percent(topTopic.cost, total)} % va a ${topTopic.label.toLocaleLowerCase("es-BO")}.`,
      restTopics.length
        ? `${restTopics.map((row) => row.label).join(", ").replace(/, ([^,]*)$/, " y $1")} suman ${percent(restCost, total)} % de la inversión, aunque son ${count(restCount)} de los ${count(props.scope.count)} proyectos.`
        : "",
    ].filter(Boolean),
    figures: [
      { value: percent(top.cost, total) + " %", label: "de la inversión la ejecuta " + institutionName(top.code) },
      { value: percent(topTopic.cost, total) + " %", label: "va a " + topTopic.label.toLocaleLowerCase("es-BO") },
    ],
  };
});
</script>

<template>
  <div>
    <div class="mt-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-l-[6px] border-brand-copper bg-brand-navy px-4 py-3 text-white">
      <h2 class="text-[15.5px] font-semibold text-white">Proyectos e inversión · Departamento de La Paz</h2>
      <p class="text-[12.5px] text-[#E3CC93]">Gobernación (POA 2027) y ABC (mayo 2026)</p>
    </div>
    <SitdFigures :items="figures" />

    <SitdStatusBar :title="'¿En qué estado están los ' + count(scope.count) + ' proyectos?'" :statuses="scope.statuses" lede="Un color por estado. Verde: avanza; ámbar: todavía no empieza; rojo: está detenido." />
    <SitdAdvanceTable
      title="Inversión y avance por región"
      lede="Cuánto se invierte en cada región y qué parte de sus proyectos avanza. Un proyecto que cruza regiones cuenta en cada una."
      column="Región"
      :rows="regionRows"
    />

    <SitdTopicRings :rows="topics" />

    <SitdSection title="¿Quién ejecuta la inversión?">
      <ul class="mt-4 border-t border-brand-navy">
        <li v-for="item in scope.institutions" :key="item.code" class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-2 border-b border-border-soft py-3.5 sm:grid-cols-[11rem_minmax(0,1fr)_10rem]">
          <span>
            <b class="block text-[14px] font-semibold text-heading">{{ institutionLabel(item.code, item.name) }}</b>
            <span class="text-[12.5px] text-[#5E636B]">{{ count(item.count) }} proyectos</span>
          </span>
          <span class="order-3 col-span-2 h-3 bg-[#E6E3D8] sm:order-none sm:col-span-1">
            <span class="block h-full" :style="{ width: (item.cost / institutionMax) * 100 + '%', background: item.code === 'GADLP' ? '#A78A48' : '#1D2532' }" />
          </span>
          <span class="text-right text-[12.5px] text-[#5E636B]"><b class="text-[14px] font-semibold tabular-nums text-heading">{{ mmBs(item.cost) }}</b> MM Bs · {{ percent(item.cost, scope.cost) }} %</span>
        </li>
      </ul>
    </SitdSection>

    <SitdTopProjects title="Los proyectos de mayor inversión" :projects="scope.projects" :place="place" scope="del departamento" />
    <SitdCallout v-if="callout" v-bind="callout" />
  </div>
</template>
