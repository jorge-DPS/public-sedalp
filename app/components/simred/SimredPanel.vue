<script setup lang="ts">
import { simredTopics, type SimredTopic } from "~/data/simredTopics";
import type { SimredPanelData, SimredProject } from "~/composables/useSimredData";
import type { SimredColumn } from "~/components/simred/SimredColumns.vue";
import type { SimredRing } from "~/components/simred/SimredRings.vue";
import type { SimredLightRow } from "~/components/simred/SimredRegionLights.vue";
import type { SimredMatrixItem } from "~/components/simred/SimredMatrix.vue";
import { levelIn, type SimredCatalog, type SimredContext, type SimredLink } from "~/types/simred";
import { axisLabel, classColor, classesFor, count, mmBs, mmBsShort, percent, ratio, regionShortName } from "~/utils/simredFormat";

const props = defineProps<{
  context: SimredContext;
  catalog: SimredCatalog;
  topic: SimredTopic;
  link: SimredLink;
  panel?: SimredPanelData;
  status: string;
}>();
defineEmits<{ retry: [] }>();

const SOURCE = "Fuente: GADLP POA 2027 y Agenda de proyectos ABC, mayo 2026.";
const ctx = computed(() => props.context);
const level = computed(() => ctx.value.level);
const isResumen = computed(() => props.topic.id === "resumen");
const isSectorTopic = computed(() => props.topic.sectors.length > 0);
const base = computed(() => props.panel?.base.aggregate);
const topicData = computed(() => props.panel?.topic?.aggregate);
const topicLower = computed(() => props.topic.label.toLocaleLowerCase("es-BO"));
const where = computed(() => {
  const { level: current, name } = ctx.value;
  if (current === "region") return "la región " + name;
  if (current === "province") return "la provincia " + name;
  return name;
});
const regionColor = (id: number) => props.catalog.regions.find((item) => item.id === id)?.color ?? "#777C83";

/* ---------- Franja ---------- */
const band = computed(() => {
  const data = base.value;
  const c = ctx.value;
  const projects = (n: number) => count(n) + (n === 1 ? " proyecto" : " proyectos");
  if (isResumen.value || !data) {
    const facts = {
      department: ["Cartera GADLP 2027 y ABC 2026", data && projects(data.count), data && mmBs(data.cost) + " MM Bs"],
      region: [count(c.members.length) + " municipios", count(c.provinces.length) + " provincias", data && projects(data.count), data && mmBs(data.cost) + " MM Bs"],
      province: [c.region && "Región " + c.region.name, count(c.members.length) + " municipios", data && projects(data.count), data && mmBs(data.cost) + " MM Bs"],
      municipality: [c.province && "Provincia " + c.province.name, c.region && "Región " + c.region.name, data && projects(data.count), data && mmBs(data.cost) + " MM Bs"],
    }[c.level];
    const title = c.level === "department" ? "Inversión pública en La Paz" : c.title;
    return { title: isResumen.value ? title : props.topic.label + " en " + where.value, facts };
  }
  const title = props.topic.label + " en " + where.value;
  if (isSectorTopic.value) {
    const t = topicData.value;
    const sectors = (props.panel?.topicSectors.length ? props.panel.topicSectors.map((sector) => sector.name) : props.topic.sectors);
    return {
      title,
      facts: [
        sectors.join(", "),
        t && projects(t.count),
        t && mmBs(t.cost) + " MM Bs",
        t && data.cost > 0 && percent(t.cost, data.cost) + " % de la cartera",
      ],
    };
  }
  if (props.topic.id === "proyectos") return { title, facts: [projects(data.count), mmBs(data.cost) + " MM Bs"] };
  if (props.topic.id === "presupuesto") return { title, facts: ["Documentos POA publicados por los gobiernos municipales"] };
  return { title, facts: ["Sin datos publicados todavía"] };
});

/* ---------- Anillos ---------- */
function advanceRing(a: { advancing: number; count: number }, short = false): SimredRing {
  return {
    key: "avanzan", value: ratio(a.advancing, a.count), display: percent(a.advancing, a.count), color: "green", word: "avanzan",
    detail: `${count(a.advancing)} de ${count(a.count)} proyectos ${short ? "" : "están "}en ejecución o concluidos`.replace("  ", " "),
  };
}

function stalledRing(a: { stalled: number; count: number; stalledCost: number }, projects?: readonly SimredProject[]): SimredRing {
  const single = a.stalled === 1 ? projects?.find((project) => project.light === "red") : undefined;
  return {
    key: "paralizados", value: ratio(a.stalled, a.count), display: percent(a.stalled, a.count), color: "red",
    word: a.stalled === 1 ? "paralizado" : "paralizados",
    detail: single ? `${single.name}, ${mmBs(single.cost)} MM Bs`
      : a.stalled ? `${count(a.stalled)} proyectos paralizados o retrasados, por ${mmBsShort(a.stalledCost)} MM Bs` : "ningún proyecto paralizado o retrasado",
  };
}

const memberCoverage = computed(() => {
  const withProjects = new Set((props.panel?.children ?? []).filter((row) => row.count > 0).map((row) => row.id));
  const members = ctx.value.members;
  const without = members.filter((item) => !withProjects.has(item.id)).map((item) => item.name);
  return { with: members.length - without.length, total: members.length, without };
});

function listNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join("");
  return names.slice(0, -1).join(", ") + " y " + names.at(-1);
}

const topTopic = computed(() => {
  const sectors = props.panel?.base.sectors ?? [];
  const rows = simredTopics.filter((topic) => topic.sectors.length).map((topic) => {
    const list = sectors.filter((sector) => sector.topic === topic.id);
    return { topic, cost: list.reduce((sum, sector) => sum + sector.cost, 0), count: list.reduce((sum, sector) => sum + sector.count, 0) };
  }).sort((a, b) => b.cost - a.cost);
  return rows[0];
});

const rank = computed(() => {
  const rows = [...(props.panel?.children ?? [])].sort((a, b) => b.cost - a.cost);
  const index = rows.findIndex((row) => row.id === ctx.value.id);
  return { position: index + 1, total: ctx.value.regionMemberIds?.length ?? rows.length };
});

const rings = computed<SimredRing[]>(() => {
  const data = base.value;
  const panel = props.panel;
  if (!data || !panel) return [];
  const c = ctx.value;

  if (isSectorTopic.value) {
    const t = topicData.value;
    if (!t || !t.count) return [];
    const sectors = [...(panel.topic?.sectors ?? [])].filter((sector) => sector.count > 0).sort((a, b) => b.cost - a.cost);
    const top = sectors[0];
    const rest = sectors.slice(1).map((sector) => sector.name.toLocaleLowerCase("es-BO"));
    const third: SimredRing = (() => {
      if (c.level === "municipality") {
        const parentCost = panel.parent?.cost ?? 0;
        return {
          key: "region", value: ratio(t.cost, parentCost), display: percent(t.cost, parentCost), color: "navy",
          word: "de la región",
          detail: c.region ? `${mmBs(t.cost)} de ${mmBs(parentCost)} MM Bs de ${topicLower.value} en ${c.region.name}` : "sin región de referencia",
        };
      }
      const rows = panel.children;
      const total = c.level === "department" ? props.catalog.regions.length : c.members.length;
      const reached = rows.filter((row) => row.count > 0).length;
      const noun = c.level === "department" ? "regiones" : "municipios";
      return {
        key: "cobertura", value: ratio(reached, total), display: percent(reached, total), color: "navy",
        word: "de los " + noun,
        detail: reached === total ? `los ${count(total)} tienen al menos un proyecto` : `${count(reached)} de ${count(total)} tienen al menos un proyecto`,
      };
    })();
    return [
      advanceRing(t, true),
      top ? {
        key: "sector", value: ratio(top.cost, t.cost), display: percent(top.cost, t.cost), color: "copper",
        word: "va a " + top.name.toLocaleLowerCase("es-BO"),
        detail: `${count(top.count)} ${top.count === 1 ? "proyecto" : "proyectos"}${rest.length ? "; el resto, " + listNames(rest) : ""}`,
      } : { key: "sector", value: 0, display: "0", color: "copper", word: "por sector", detail: "sin sectores con proyectos" },
      third,
      stalledRing(t, panel.projects),
    ];
  }

  if (props.topic.id !== "resumen" && props.topic.id !== "proyectos") return [];
  if (!data.count) return [];

  const first = [advanceRing(data, c.level !== "department"), stalledRing(data, panel.projects)];
  if (c.level === "department" || props.topic.id === "proyectos") {
    const abc = panel.base.institutions.find((item) => item.code === "ABC");
    const gadlp = panel.base.institutions.find((item) => item.code === "GADLP");
    const institutionRing: SimredRing = abc ? {
      key: "abc", value: ratio(abc.cost, data.cost), display: percent(abc.cost, data.cost), color: "navy", word: "lo invierte la ABC",
      detail: `${mmBsShort(abc.cost)} MM Bs en carreteras${gadlp ? "; la Gobernación, " + mmBsShort(gadlp.cost) : ""}`,
    } : { key: "abc", value: 0, display: "0", color: "navy", word: "lo invierte la ABC", detail: "sin proyectos de la ABC" };
    const top = topTopic.value;
    return [...first, institutionRing, top ? {
      key: "tema", value: ratio(top.cost, data.cost), display: percent(top.cost, data.cost), color: "copper",
      word: "va a " + top.topic.label.toLocaleLowerCase("es-BO"),
      detail: `${mmBsShort(top.cost)} MM Bs en ${count(top.count)} proyectos de ${top.topic.description.toLocaleLowerCase("es-BO")}`,
    } : institutionRing];
  }
  if (c.level === "region" || c.level === "province") {
    const cov = memberCoverage.value;
    const coverage: SimredRing = {
      key: "cobertura", value: ratio(cov.with, cov.total), display: percent(cov.with, cov.total), color: "navy", word: "de los municipios",
      detail: cov.without.length ? `${count(cov.with)} de ${count(cov.total)} tienen proyectos; ${cov.without.length > 3 ? count(cov.without.length) + " no tienen" : listNames(cov.without) + ","} ninguno` : `los ${count(cov.total)} tienen al menos un proyecto`,
    };
    if (c.level === "province" && panel.parent && c.region) {
      return [...first, coverage, {
        key: "region", value: ratio(data.cost, panel.parent.cost), display: percent(data.cost, panel.parent.cost), color: "copper", word: "de la región",
        detail: `${mmBs(data.cost)} de ${mmBs(panel.parent.cost)} MM Bs de ${c.region.name}`,
      }];
    }
    const biggest = panel.projects?.[0];
    return [...first, coverage, biggest ? {
      key: "mayor", value: ratio(biggest.cost, data.cost), display: percent(biggest.cost, data.cost), color: "copper", word: "en un solo proyecto",
      detail: `${biggest.name} (${biggest.institution})`,
    } : coverage];
  }
  // Municipio
  const top = topTopic.value;
  const parentCost = panel.parent?.cost ?? 0;
  return [
    advanceRing(data, true),
    stalledRing(data, panel.projects),
    top ? {
      key: "tema", value: ratio(top.cost, data.cost), display: percent(top.cost, data.cost), color: "copper",
      word: "va a " + top.topic.label.toLocaleLowerCase("es-BO"),
      detail: `${count(top.count)} ${top.count === 1 ? "proyecto" : "proyectos"}, ${mmBs(top.cost)} MM Bs`,
    } : { key: "tema", value: 0, display: "0", color: "copper", word: "por temática", detail: "sin proyectos" },
    {
      key: "region", value: ratio(data.cost, parentCost), display: percent(data.cost, parentCost), color: "navy", word: "de la región",
      detail: rank.value.position > 0 ? `puesto ${rank.value.position} de ${rank.value.total} municipios por inversión` : "sin proyectos en la región",
    },
  ];
});

/* ---------- Gráficos ---------- */
const classes = computed(() => classesFor((props.panel?.children ?? []).map((row) => row.cost)));

const regionColumns = computed<SimredColumn[]>(() => [...(props.panel?.children ?? [])].sort((a, b) => b.cost - a.cost).map((row) => ({
  key: row.id,
  label: axisLabel(regionShortName(row.name)),
  title: regionShortName(row.name),
  value: row.cost,
  display: isSectorTopic.value ? mmBs(row.cost) : mmBsShort(row.cost),
  color: isSectorTopic.value ? classColor(row.cost, classes.value) : regionColor(row.id),
})));

const memberNames = computed(() => new Map(ctx.value.members.map((item) => [item.id, item.name])));
const municipalityColumns = computed<SimredColumn[]>(() => [...(props.panel?.children ?? [])]
  .filter((row) => row.cost > 0 && memberNames.value.has(row.id))
  .sort((a, b) => b.cost - a.cost)
  .map((row) => {
    const name = memberNames.value.get(row.id) ?? row.name;
    return {
      key: row.id, label: axisLabel(name), title: name, value: row.cost,
      display: isSectorTopic.value ? mmBs(row.cost) : mmBsShort(row.cost),
      color: isSectorTopic.value ? classColor(row.cost, classes.value) : "#A78A48",
    };
  }));

const lightRows = computed<SimredLightRow[]>(() => {
  const lights = props.panel?.childLights;
  if (!lights) return [];
  return props.catalog.regions.map((region) => {
    const value = lights[region.id] ?? { advancing: 0, stalled: 0, total: 0 };
    return { id: region.id, name: regionShortName(region.name), color: region.color ?? "#777C83", ...value, to: props.link("region", region.id) };
  });
});

const matrixItems = computed<SimredMatrixItem[]>(() => {
  const projects = props.panel?.projects ?? [];
  const costs = new Map((props.panel?.children ?? []).map((row) => [row.id, row.cost]));
  return ctx.value.members.map((item) => {
    const own = projects.filter((project) => project.municipalities.some((entry) => entry.id === item.id));
    return {
      id: item.id, name: item.name, cost: costs.get(item.id) ?? own.reduce((sum, project) => sum + project.cost, 0),
      advancing: own.filter((project) => project.light === "green").length, total: own.length,
      to: props.link("municipality", item.id),
    };
  });
});
const matrixEmpty = computed(() => matrixItems.value.filter((item) => !item.total).map((item) => item.name).sort((a, b) => a.localeCompare(b, "es-BO")));

const childTitle = computed(() => (isSectorTopic.value ? props.topic.label : "Cartera") + (level.value === "department" ? " por región" : " por municipio"));
const childLede = computed(() => {
  if (isSectorTopic.value) return "MM Bs. El mismo tono que en el mapa: más oscuro, más inversión.";
  if (level.value === "department") return "Costo total en MM Bs. Un proyecto que cruza regiones cuenta en cada una.";
  const without = memberCoverage.value.without;
  return "MM Bs. Un proyecto que llega a varios municipios cuenta en cada uno." + (without.length ? " " + listNames(without) + (without.length === 1 ? " no tiene" : " no tienen") + " proyectos." : "");
});

const missing = computed(() => {
  if (isResumen.value && level.value === "municipality") {
    return [
      { title: "Población.", detail: "Sin datos aún. Se cargará del Censo 2024 (INE)." },
      { title: "Servicios básicos.", detail: "Solo inversión. Falta la cobertura de agua, saneamiento y electricidad por hogar." },
    ];
  }
  return isResumen.value ? [] : [...(props.topic.missing ?? [])];
});

const clickHint = computed(() => {
  if (isResumen.value || level.value === "municipality") return undefined;
  return level.value === "department" ? "una región" : "un municipio";
});

const budgetMunicipalities = computed(() => ctx.value.members);
const budgetScope = computed(() => ({ level: ctx.value.level, id: ctx.value.id, name: ctx.value.name }));
</script>

<template>
  <div class="min-w-0 px-5 pb-12 sm:px-8 xl:px-12">
    <div v-if="status === 'error'" class="mt-8 border-l-2 border-brand-copper pl-4" role="alert">
      <p class="text-[14px] text-body">No se pudo consultar la cartera de inversión.</p>
      <button type="button" class="mt-2 min-h-10 text-[14px] font-semibold underline" @click="$emit('retry')">Reintentar</button>
    </div>
    <template v-else>
      <SimredBand :title="band.title" :facts="band.facts" />
      <p v-if="!panel" class="mt-8 text-[13px] text-body" role="status">Cargando datos…</p>

      <template v-else>
        <p v-if="isSectorTopic && topicData && !topicData.count" class="mt-8 border-l-[3px] border-brand-copper pl-3 text-[14px] leading-relaxed text-[#3E444D]">
          No hay proyectos de {{ topicLower }} registrados {{ levelIn[level] }}.
        </p>
        <SimredRings v-if="rings.length" :rings="rings" />

        <!-- ===== Resumen ===== -->
        <template v-if="isResumen">
          <template v-if="level === 'department'">
            <SimredSection :title="childTitle" :lede="childLede"><SimredColumns :columns="regionColumns" /></SimredSection>
            <SimredRegionLights :rows="lightRows" />
            <SimredInvestmentTree :sectors="panel.base.sectors" :total="panel.base.aggregate.cost" />
            <SimredTopicIndex :sectors="panel.base.sectors" :level="level" :id="context.id" :link="link" />
            <p class="mt-6 text-[12.5px] text-[#5E636B]">{{ SOURCE }} Faltan 6 proyectos de alcance departamental, que aún no están cargados.</p>
          </template>

          <template v-else-if="level === 'region'">
            <SimredMatrix :items="matrixItems" :empty="matrixEmpty" />
            <SimredSection :title="childTitle" :lede="childLede"><SimredColumns :columns="municipalityColumns" /></SimredSection>
            <SimredInvestmentTree :sectors="panel.base.sectors" :total="panel.base.aggregate.cost" />
            <SimredSection v-if="context.provinces.length" title="Provincias de la región" lede="Las provincias son una referencia administrativa: algunas tienen municipios en más de una región.">
              <ul class="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-brand-navy pt-3 text-[13.5px]">
                <li v-for="item in context.provinces" :key="item.id"><NuxtLink :to="link('province', item.id)" class="font-medium text-heading underline decoration-brand-copper underline-offset-4 hover:text-[#6E5A2C]">{{ item.name }}</NuxtLink></li>
              </ul>
            </SimredSection>
            <SimredTopicIndex :sectors="panel.base.sectors" :level="level" :id="context.id" :link="link" />
            <p class="mt-6 text-[12.5px] text-[#5E636B]">Un proyecto que llega a varios municipios cuenta en cada uno. {{ SOURCE }}</p>
          </template>

          <template v-else-if="level === 'province'">
            <SimredTopicIndex :sectors="panel.base.sectors" :level="level" :id="context.id" :link="link" />
            <SimredSection :title="childTitle" :lede="childLede"><SimredColumns :columns="municipalityColumns" /></SimredSection>
            <SimredInvestmentTree :sectors="panel.base.sectors" :total="panel.base.aggregate.cost" />
            <p class="mt-6 text-[12.5px] text-[#5E636B]">Un proyecto que llega a varios municipios de la provincia cuenta una sola vez. {{ SOURCE }}</p>
          </template>

          <template v-else>
            <SimredInvestmentTree :sectors="panel.base.sectors" :total="panel.base.aggregate.cost" />
            <SimredProjectLights :projects="panel.projects ?? []" :municipality-id="context.id ?? undefined" />
            <SimredTopicIndex :sectors="panel.base.sectors" :level="level" :id="context.id" :link="link" />
            <SimredMissing :items="missing" />
            <p class="mt-6 text-[12.5px] text-[#5E636B]">{{ SOURCE }}</p>
          </template>
        </template>

        <!-- ===== Temática con sectores ===== -->
        <template v-else-if="isSectorTopic">
          <template v-if="topicData?.count">
            <SimredSection v-if="level === 'department'" :title="childTitle" :lede="childLede"><SimredColumns :columns="regionColumns" /></SimredSection>
            <SimredSection v-else-if="level !== 'municipality' && municipalityColumns.length" :title="childTitle" :lede="childLede"><SimredColumns :columns="municipalityColumns" /></SimredSection>
            <SimredInvestmentTree
              :sectors="panel.topic?.sectors ?? []"
              lede="Barra oscura: parte de la cartera de la temática. Barra cobre: reparto entre sus sectores."
            />
            <SimredProjectLights v-if="panel.projects" title="Proyectos de la temática" :projects="panel.projects" :municipality-id="level === 'municipality' ? context.id ?? undefined : undefined" />
          </template>
          <SimredMissing :items="missing" />
          <p v-if="clickHint" class="mt-8 border-l-[3px] border-[#2F5E45] pl-4 text-[14px] leading-relaxed text-[#2F3B33]">
            Al hacer clic en {{ clickHint }} del mapa, seguirá viendo <b>{{ topic.label }}</b>, ahora de ese territorio. Para volver al panorama general, use la pestaña <NuxtLink :to="link(level, context.id, 'resumen')" class="font-semibold underline">Resumen</NuxtLink>.
          </p>
          <p class="mt-6 text-[12.5px] text-[#5E636B]">{{ SOURCE }}</p>
        </template>

        <!-- ===== Proyectos ===== -->
        <template v-else-if="topic.id === 'proyectos'">
          <SimredProjectLights :projects="panel.projects ?? []" title="Cartera de proyectos" :municipality-id="level === 'municipality' ? context.id ?? undefined : undefined" />
          <p class="mt-6 text-[12.5px] text-[#5E636B]">{{ SOURCE }}</p>
        </template>

        <!-- ===== Presupuesto municipal ===== -->
        <template v-else-if="topic.id === 'presupuesto'">
          <div class="simred-budget mt-8">
            <ObservatoryBudget :key="context.level + ':' + context.id" :scope="budgetScope" :municipalities="budgetMunicipalities" />
          </div>
          <SimredMissing :items="missing" />
          <p class="mt-6 text-[12.5px] text-[#5E636B]">Fuente: documentos POA publicados por cada gobierno municipal en SIMRED.</p>
        </template>

        <!-- ===== Sin datos (Población) ===== -->
        <template v-else>
          <SimredMissing :items="missing" />
        </template>
      </template>
    </template>
  </div>
</template>
