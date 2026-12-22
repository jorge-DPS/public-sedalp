<script setup lang="ts">
import type { SitdProject, SitdScope } from "~/composables/useSitdData";
import type { SitdFigure } from "~/components/sitd/SitdFigures.vue";
import type { SitdAdvanceRow } from "~/components/sitd/SitdAdvanceTable.vue";
import type { SimredMatrixItem } from "~/components/simred/SimredMatrix.vue";
import { sectorTopics } from "~/data/simredTopics";
import { levelLabel, levelNoun, type SimredCatalog, type SimredContext, type SimredLink } from "~/types/simred";
import { advanceBy, advanceOf, lightColor, share, statusesOf, topicAdvance } from "~/utils/sitdStats";
import { count, mmBs, percent } from "~/utils/simredFormat";

const props = defineProps<{
  context: SimredContext;
  catalog: SimredCatalog;
  link: SimredLink;
  scope?: SitdScope | null;
  department?: SitdScope | null;
  status: string;
}>();
defineEmits<{ retry: [] }>();

const ctx = computed(() => props.context);
const projects = computed(() => props.scope?.projects ?? []);
const own = computed(() => advanceOf(projects.value));
const dep = computed(() => advanceOf(props.department?.projects ?? []));
const article = computed(() => ({ region: "la región", province: "la provincia", municipality: "el municipio", department: "el departamento" })[ctx.value.level]);

const subtitle = computed(() => {
  const c = ctx.value;
  if (c.level === "region") return `${count(c.members.length)} municipios · ${count(c.provinces.length)} provincias`;
  if (c.level === "province") return [count(c.members.length) + " municipios", c.region && "Región " + c.region.name].filter(Boolean).join(" · ");
  return [c.province && "Provincia " + c.province.name, c.region && "Región " + c.region.name].filter(Boolean).join(" · ");
});

const figures = computed<SitdFigure[]>(() => {
  const s = props.scope;
  if (!s) return [];
  const depCount = props.department?.count ?? 0;
  const depCost = props.department?.cost ?? 0;
  return [
    { key: "proyectos", label: "Proyectos", value: count(s.count), detail: depCount ? `el ${percent(s.count, depCount)} % de los del departamento` : "publicados" },
    { key: "inversion", label: "Inversión", value: mmBs(s.cost), detail: depCost ? `MM Bs: el ${percent(s.cost, depCost)} % del departamento` : "millones de bolivianos (MM Bs)" },
    {
      key: "avanzan", label: "Avanzan", value: percent(own.value.advancing, own.value.total) + " %",
      color: own.value.light ? lightColor[own.value.light] : undefined,
      detail: `${count(own.value.advancing)} de ${count(own.value.total)}` + (dep.value.total ? ` (departamento: ${percent(dep.value.advancing, dep.value.total)} %)` : ""),
    },
    { key: "paralizados", label: "Paralizados", value: count(own.value.stalled), detail: "proyectos paralizados o retrasados" },
  ];
});

const statuses = computed(() => props.scope?.statuses.length ? props.scope.statuses : statusesOf(projects.value));
const topics = computed(() => topicAdvance(projects.value));
const missingTopics = computed(() => {
  const present = new Set(topics.value.map((row) => row.id));
  const names = sectorTopics.filter((topic) => !present.has(topic.id) && topic.id !== "economia").map((topic) => topic.label.toLocaleLowerCase("es-BO"));
  if (!names.length) return undefined;
  return `Sin proyectos de ${names.join(", ").replace(/, ([^,]*)$/, " ni de $1")} en ${article.value === "el municipio" ? "este municipio" : "esta " + article.value.replace("la ", "")}.`;
});

const provinceRows = computed<SitdAdvanceRow[]>(() => {
  const ids = ctx.value.provinces.map((item) => item.id);
  const values = advanceBy(projects.value, "provinceIds", ids);
  return ctx.value.provinces.map((item) => ({ id: item.id, name: item.name, advance: values.get(item.id) ?? advanceOf([]), to: props.link("province", item.id) }))
    .filter((row) => row.advance.total > 0)
    .sort((a, b) => b.advance.cost - a.advance.cost);
});

const municipalityRows = computed<SitdAdvanceRow[]>(() => {
  const values = advanceBy(projects.value, "municipalityIds", ctx.value.members.map((item) => item.id));
  return ctx.value.members.map((item) => ({ id: item.id, name: item.name, advance: values.get(item.id) ?? advanceOf([]), to: props.link("municipality", item.id) }))
    .filter((row) => row.advance.total > 0)
    .sort((a, b) => b.advance.cost - a.advance.cost);
});

const matrixItems = computed<SimredMatrixItem[]>(() => {
  const values = advanceBy(projects.value, "municipalityIds", ctx.value.members.map((item) => item.id));
  return ctx.value.members.map((item) => {
    const value = values.get(item.id) ?? advanceOf([]);
    return { id: item.id, name: item.name, cost: value.cost, advancing: value.advancing, total: value.total, to: props.link("municipality", item.id) };
  });
});
const withoutProjects = computed(() => matrixItems.value.filter((item) => !item.total).map((item) => item.name).sort((a, b) => a.localeCompare(b, "es-BO")));

const members = computed(() => new Set(ctx.value.memberIds));
const place = (project: SitdProject) => {
  const names = project.municipalityNames.filter((_, index) => members.value.has(project.municipalityIds[index] ?? -1));
  const list = (ctx.value.level === "municipality" ? project.municipalityNames : names).slice(0, 3);
  return list.join(", ") + (project.municipalityNames.length > list.length && ctx.value.level !== "municipality" ? " y otros" : "");
};

const callout = computed(() => {
  const s = props.scope;
  const top = projects.value[0];
  if (!s || !top || !s.cost) return undefined;
  const topShare = share(top.cost, s.cost);
  const second = projects.value[1];
  const paragraphs = [
    `${top.name} (${top.institution}) concentra ${mmBs(top.cost)} MM Bs` + (second ? `; le sigue ${second.name}, con ${mmBs(second.cost)} MM Bs.` : "."),
  ];
  const figures = [{ value: percent(top.cost, s.cost) + " %", label: "de la inversión, en un solo proyecto" }];
  if (ctx.value.level !== "municipality") {
    const without = withoutProjects.value;
    if (without.length) paragraphs.push(`${without.length > 4 ? count(without.length) + " municipios" : without.join(", ").replace(/, ([^,]*)$/, " y $1")} todavía no ${without.length === 1 ? "tiene" : "tienen"} proyectos registrados.`);
    figures.push({ value: `${count(without.length)} de ${count(ctx.value.members.length)}`, label: "municipios sin ningún proyecto" });
  } else {
    figures.push({ value: percent(own.value.advancing, own.value.total) + " %", label: "de sus proyectos avanza" });
  }
  return {
    title: topShare > 0.5 ? "Más de la mitad en un solo proyecto" : topShare > 0.3 ? "Un proyecto pesa mucho" : "La inversión está repartida",
    paragraphs,
    figures,
  };
});
</script>

<template>
  <div>
    <div class="mt-6 flex items-center gap-4">
      <span class="size-12 shrink-0 rounded-full border-[3px]" :style="{ borderColor: context.color }" aria-hidden="true" />
      <div class="min-w-0">
        <p class="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#6E5A2C]">{{ levelLabel[context.level] }}</p>
        <h2 class="text-[24px] font-semibold leading-tight text-heading">{{ context.name }}</h2>
        <p class="text-[13px] text-[#5E636B]">{{ subtitle }}</p>
      </div>
    </div>
    <div class="mt-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-l-[6px] bg-brand-navy px-4 py-3 text-white" :style="{ borderLeftColor: context.color }">
      <p class="text-[15px] font-semibold">Proyectos e inversión {{ levelNoun[context.level].replace("de la", "en la").replace("del", "en el") }}</p>
      <p class="text-[12.5px] text-[#E3CC93]">frente al departamento</p>
    </div>

    <div v-if="status === 'error'" class="mt-6 border-l-2 border-brand-copper pl-4" role="alert">
      <p class="text-[14px] text-body">No se pudo consultar la cartera de inversión.</p>
      <button type="button" class="mt-2 min-h-10 text-[14px] font-semibold underline" @click="$emit('retry')">Reintentar</button>
    </div>
    <p v-else-if="!scope" class="mt-6 text-[13px] text-body" role="status">Cargando datos…</p>
    <template v-else>
      <SitdFigures :items="figures" />
      <p v-if="!scope.count" class="mt-8 border-l-[3px] border-brand-copper pl-3 text-[14px] text-[#3E444D]">No hay proyectos registrados en {{ article }}.</p>
      <template v-else>
        <SitdStatusBar :title="'Estado de los ' + count(scope.count) + ' proyectos'" :statuses="statuses" />
        <SitdAdvanceTable
          v-if="context.level === 'region' && provinceRows.length"
          title="Inversión y avance por provincia"
          lede="Un proyecto que llega a dos provincias cuenta en ambas."
          column="Provincia"
          :rows="provinceRows"
        />
        <SitdAdvanceTable
          v-if="context.level === 'province' && municipalityRows.length"
          title="Inversión y avance por municipio"
          lede="Un proyecto que llega a dos municipios cuenta en ambos."
          column="Municipio"
          :rows="municipalityRows"
        />
        <div v-if="context.level !== 'municipality'" class="sitd-matrix">
          <SimredMatrix :items="matrixItems" :empty="withoutProjects" />
        </div>
        <SitdTopicRings :rows="topics" lede="La marca negra es la meta de 2 de cada 3." :note="missingTopics" />
        <SitdTopProjects :title="'Los proyectos de mayor inversión en ' + article" :projects="projects" :place="place" :scope="levelNoun[context.level]" />
        <SitdCallout v-if="callout" v-bind="callout" />
      </template>
    </template>
  </div>
</template>

<style scoped>
.sitd-matrix :deep(section) {
  margin-top: 3rem;
}
.sitd-matrix :deep(h2) {
  font-size: 17px;
}
</style>
