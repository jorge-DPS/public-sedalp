<script setup lang="ts">
import type { SitdProject, SitdScope } from "~/composables/useSitdData";
import type { SitdFigure } from "~/components/sitd/SitdFigures.vue";
import type { SitdAdvanceRow } from "~/components/sitd/SitdAdvanceTable.vue";
import type { SitdMatrixItem } from "~/components/sitd/SitdMatrix.vue";
import type { SitdBar } from "~/components/sitd/SitdBars.vue";
import type { SitdMissingRow } from "~/components/sitd/SitdMissing.vue";
import type { SimredCatalog, SimredContext, SimredLink } from "~/types/simred";
import {
  DEFAULT_TOPIC, ROADS, SOCIAL, WATER, advanceBy, advanceOf, bySectors, colorOf, costOf, grayColor, institutionPhrase,
  lightColor, listOf, numberWord, projectsOf, regionPhrase, sitdTopics, type SitdTopic,
} from "~/utils/sitdStats";
import { count, mmBs, mmBsShort, percent, ratio, regionShortName } from "~/utils/simredFormat";

const props = defineProps<{
  context: SimredContext;
  catalog: SimredCatalog;
  link: SimredLink;
  topic: SitdTopic;
  /** Cartera del territorio (en el departamento, la del departamento). */
  scope?: SitdScope | null;
  department?: SitdScope | null;
  status: string;
}>();
defineEmits<{ retry: [] }>();

const ctx = computed(() => props.context);
const level = computed(() => ctx.value.level);
const whole = computed(() => props.topic.id === DEFAULT_TOPIC);
const all = computed(() => props.scope?.projects ?? []);
const works = computed(() => projectsOf(all.value, props.topic));
const adv = computed(() => advanceOf(works.value));
/** En toda la cartera, las cifras agregadas por Laravel; en un tema, la suma de sus obras. */
const total = computed(() => whole.value && props.scope ? props.scope.count : adv.value.total);
const cost = computed(() => whole.value && props.scope ? props.scope.cost : adv.value.cost);
const obras = (value: number) => value === 1 ? "obra" : "obras";

const where = computed(() => ({
  department: "La Paz",
  region: regionPhrase(ctx.value.name),
  province: "la provincia " + ctx.value.name,
  municipality: ctx.value.name,
})[level.value]);

const eyebrow = computed(() => {
  const c = ctx.value;
  const parts = {
    department: ["Departamento de La Paz"],
    region: ["Región " + c.name, count(c.members.length) + " municipios", count(c.provinces.length) + " provincias"],
    province: ["Provincia " + c.name, count(c.members.length) + " municipios", c.region?.name ?? ""],
    municipality: [c.name, c.province ? "Provincia " + c.province.name : "", c.region?.name ?? ""],
  }[c.level].filter(Boolean);
  if (!whole.value) parts.push(props.topic.label);
  return parts.join(" · ");
});

const headline = computed(() => {
  if (!total.value) return whole.value ? `En ${where.value} todavía no hay obras registradas` : `En ${where.value} todavía no hay obras de ${props.topic.phrase}`;
  const amount = `${mmBsShort(cost.value)} millones de bolivianos`;
  if (!whole.value) {
    return level.value === "department" ? `En ${props.topic.phrase} se invierten ${amount}` : `En ${where.value} se invierten ${amount} en ${props.topic.phrase}`;
  }
  return `En ${where.value} se invierten ${amount} en ${count(total.value)} ${obras(total.value)}`;
});

/* Pesos dentro del territorio. */
const share = (part: number) => cost.value > 0 ? part / cost.value : 0;
const roadsShare = computed(() => share(costOf(bySectors(works.value, ROADS))));
const roadWords = computed(() => bySectors(works.value, ["Puentes"]).length ? "caminos y puentes" : "caminos");

const lede = computed(() => {
  if (!total.value) return whole.value ? "Cuando la Gobernación o la ABC registren obras aquí, aparecerán en esta página." : "Las demás obras del territorio están en «Proyectos e inversión».";
  if (!whole.value) {
    const depCost = level.value === "department" ? props.scope?.cost ?? 0 : costOf(all.value);
    const parts = [`Es el ${percent(cost.value, depCost)} % de todo el dinero invertido en ${level.value === "department" ? "el departamento" : where.value}.`];
    const sectors = props.topic.sectors.map((name) => ({ name, cost: costOf(bySectors(works.value, [name])) })).sort((a, b) => b.cost - a.cost);
    const top = sectors[0];
    if (sectors.length > 1 && top && share(top.cost) >= 0.5) {
      parts.push(`${share(top.cost) >= 0.75 ? "Casi todo" : "La mayor parte"} (${percent(top.cost, cost.value)} %) va a ${top.name.toLocaleLowerCase("es-BO")}.`);
    }
    return parts.join(" ");
  }
  if (level.value === "department") {
    return `Son obras de la Gobernación y de la ABC (Administradora Boliviana de Carreteras) en las ${count(props.catalog.regions.length)} regiones del departamento.`;
  }
  if (level.value === "municipality") {
    const parts: string[] = [];
    const ranking = regionRanking.value;
    if (ranking) parts.push(ranking === 1 ? "Es el municipio que más inversión recibe en su región." : `Es el ${ranking}.º municipio que más inversión recibe en su región.`);
    if (roadsShare.value >= 0.75) parts.push(`Casi todo el dinero va a ${roadWords.value}.`);
    else if (roadsShare.value >= 0.5) parts.push(`La mayor parte del dinero va a ${roadWords.value}.`);
    return parts.join(" ");
  }
  const top = works.value[0];
  if (!top) return "";
  const part = share(top.cost);
  const amount = part >= 0.45 ? "La mitad" : part >= 0.3 ? "Un tercio" : part >= 0.2 ? "Una cuarta parte" : "";
  return amount
    ? `${amount} de ese dinero es una sola obra: ${top.name}, de ${institutionPhrase(top.institution)}.`
    : `La obra más grande es ${top.name}, de ${institutionPhrase(top.institution)}, con ${mmBs(top.cost)} millones.`;
});

/** Puesto del municipio por inversión dentro de su región. */
const regionRanking = computed(() => {
  const region = ctx.value.region;
  const dep = props.department?.projects;
  if (!region || !dep || !ctx.value.municipality) return undefined;
  const ids = props.catalog.municipalities.filter((item) => item.region_id === region.id).map((item) => item.id);
  const values = advanceBy(dep, "municipalityIds", ids);
  const sorted = [...values].sort((a, b) => b[1].cost - a[1].cost).map(([id]) => id);
  const index = sorted.indexOf(ctx.value.municipality.id);
  return index >= 0 ? index + 1 : undefined;
});

/* Municipios del territorio y su avance (del tema). */
const memberAdvance = computed(() => advanceBy(works.value, "municipalityIds", ctx.value.members.map((item) => item.id)));
const withoutWorks = computed(() => ctx.value.members.filter((item) => !memberAdvance.value.get(item.id)?.total).map((item) => item.name).sort((a, b) => a.localeCompare(b, "es-BO")));

const figures = computed<SitdFigure[]>(() => {
  const a = adv.value;
  if (!a.total) return [];
  const pct = percent(a.advancing, a.total);
  const ring = { share: ratio(a.advancing, a.total), color: colorOf(a.light) };
  const stalledNames = works.value.filter((project) => project.light === "red").map((project) => project.name);

  if (!whole.value) {
    const list: SitdFigure[] = [
      { key: "obras", value: count(a.total), detail: `${obras(a.total)} de ${props.topic.works}` },
      {
        key: "avanza", value: pct + " %", ring,
        detail: `ya está en marcha o terminada (${count(a.advancing)} de ${count(a.total)}); ` + (a.stalled ? `${count(a.stalled)} ${a.stalled === 1 ? "está detenida" : "están detenidas"}` : "ninguna está detenida"),
      },
    ];
    list.push(props.topic.census
      ? { key: "censo", value: "—", dot: grayColor, detail: `sin dato de ${props.topic.census}: llegará con el Censo 2024` }
      : { key: "detenidas", value: count(a.stalled), dot: a.stalled ? lightColor.red : grayColor, detail: `${obras(a.stalled)} ${a.stalled === 1 ? "está detenida" : "están detenidas"}` });
    return list;
  }

  const list: SitdFigure[] = [];
  if (level.value === "municipality") {
    list.push({ key: "avanza", value: `${count(a.advancing)} de ${count(a.total)}`, ring, detail: `${obras(a.advancing)} ya ${a.advancing === 1 ? "está" : "están"} en marcha o terminadas (${pct} %)` });
    list.push({
      key: "detenidas", value: count(a.stalled), dot: a.stalled ? lightColor.red : grayColor,
      detail: a.stalled === 1 ? `obra está detenida: ${stalledNames[0]}` : a.stalled ? "obras están detenidas" : "obras detenidas",
    });
  } else {
    list.push({
      key: "avanza", value: pct + " %", ring,
      detail: level.value === "department" ? `de las obras ya está en marcha o terminada: ${count(a.advancing)} de ${count(a.total)}` : `de las obras ya está en marcha o terminada (${count(a.advancing)} de ${count(a.total)})`,
    });
    list.push({
      key: "detenidas", value: count(a.stalled), dot: a.stalled ? lightColor.red : grayColor,
      detail: (a.stalled === 1 ? "obra está detenida" : "obras están detenidas") + (level.value === "department" ? ": paralizadas o retrasadas" : ""),
    });
  }
  if (level.value === "department" || level.value === "municipality") {
    list.push({ key: "caminos", value: percent(roadsShare.value, 1) + " %", detail: `del dinero va a ${roadWords.value}` });
  } else {
    const empty = withoutWorks.value.length;
    list.push({ key: "sin-obras", value: count(empty), dot: grayColor, detail: `${empty === 1 ? "municipio no tiene" : "municipios no tienen"} ninguna obra` });
  }
  return list;
});

/* Gráfico principal. */
const byShare = (a: SitdAdvanceRow, b: SitdAdvanceRow) =>
  ratio(b.advance.advancing, b.advance.total) - ratio(a.advance.advancing, a.advance.total) || b.advance.cost - a.advance.cost;

const regionRows = computed<SitdAdvanceRow[]>(() => {
  const values = advanceBy(works.value, "regionIds", props.catalog.regions.map((item) => item.id));
  return props.catalog.regions.map((region) => ({
    id: region.id, name: regionShortName(region.name), advance: values.get(region.id) ?? advanceOf([]), to: props.link("region", region.id),
  })).sort(byShare);
});

const matrixItems = computed<SitdMatrixItem[]>(() => ctx.value.members.map((item) => ({
  id: item.id, name: item.name, advance: memberAdvance.value.get(item.id) ?? advanceOf([]), to: props.link("municipality", item.id),
})));

const bars = computed<SitdBar[]>(() => {
  if (level.value === "department") {
    return regionRows.value.map((row) => ({ id: row.id, name: row.name, cost: row.advance.cost, to: row.to })).sort((a, b) => b.cost - a.cost);
  }
  return matrixItems.value.filter((item) => item.advance.cost > 0)
    .map((item) => ({ id: item.id, name: item.name, cost: item.advance.cost, to: item.to }))
    .sort((a, b) => b.cost - a.cost);
});

/* Lo que todavía falta: solo lo que sale de los datos. */
const millions = (bob: number) => ({ value: mmBs(bob), unit: "millones de Bs" });
const none = { value: "0", unit: "obras" };

function waterRow(): SitdMissingRow {
  const water = bySectors(all.value, WATER);
  const waterCost = costOf(water);
  if (!water.length) {
    return { key: "agua", color: grayColor, title: "Agua y saneamiento", text: `No hay obras de agua potable en ${level.value === "municipality" ? "el municipio" : "la región"}.`, ...none };
  }
  if (level.value === "municipality") {
    const shared = water.length === 1 ? (water[0]?.municipalityIds.length ?? 1) - 1 : 0;
    const text = (water.length === 1 ? "Una sola obra de pozos" : `${numberWord(water.length)} obras de pozos`)
      + (shared > 0 ? `, compartida con otros ${count(shared)} ${shared === 1 ? "municipio" : "municipios"}` : "")
      + ". No se sabe cuántas familias tienen agua.";
    return { key: "agua", color: lightColor.amber, title: "Agua y saneamiento", text, ...millions(waterCost) };
  }
  const place = level.value === "province" ? "toda la provincia" : "toda la región";
  return {
    key: "agua", color: lightColor.amber, title: "Agua y saneamiento",
    text: `${water.length === 1 ? "Solo una obra" : `Solo ${count(water.length)} obras`} de pozos en ${place}: el ${percent(waterCost, costOf(all.value))} % del dinero.`,
    ...millions(waterCost),
  };
}

const missing = computed<SitdMissingRow[]>(() => {
  const rows: SitdMissingRow[] = [];
  const a = adv.value;
  if (!total.value) return rows;

  if (!whole.value) {
    if (a.waiting) {
      rows.push({
        key: "espera", color: a.waiting / a.total > 0.5 ? lightColor.red : lightColor.amber,
        title: `${count(a.waiting)} de ${count(a.total)} obras aún no empiezan`,
        text: "Están en contratación, buscando financiamiento o sin fecha de inicio.", value: count(a.waiting), unit: "obras",
      });
    }
    if (a.stalled) rows.push({ key: "detenidas", color: lightColor.red, title: `${count(a.stalled)} ${obras(a.stalled)} ${a.stalled === 1 ? "detenida" : "detenidas"}`, text: "Están paralizadas o retrasadas.", ...millions(a.stalledCost) });
    if ((level.value === "region" || level.value === "province") && withoutWorks.value.length) {
      rows.push({ key: "municipios", color: grayColor, title: `${count(withoutWorks.value.length)} municipios sin obras de este tema`, text: withoutWorks.value.length <= 5 ? listOf(withoutWorks.value) + "." : "La mayoría de los municipios todavía no tiene obras de este tema.", ...none });
    }
    rows.push({ key: "censo", color: grayColor, title: "Cobertura en los hogares", text: props.topic.census ? "Cuántas familias tienen agua, alcantarillado y luz llegará con el Censo 2024 del INE." : "Los datos de cobertura llegarán con el Censo 2024 del INE.", value: "—", unit: "por incorporar" });
    return rows.slice(0, 4);
  }

  if (level.value === "department") {
    const social = bySectors(all.value, SOCIAL);
    rows.push({
      key: "social", color: lightColor.red, title: "Agua, salud y educación tienen poca inversión",
      text: `Agua, salud, educación, riego y turismo suman solo el ${percent(costOf(social), cost.value)} % del dinero, repartido en ${count(social.length)} obras.`,
      ...millions(costOf(social)),
    });
    if (a.stalled) {
      const regions = props.catalog.regions.filter((region) => all.value.some((project) => project.light === "red" && project.regionIds.includes(region.id))).length;
      rows.push({
        key: "detenidas", color: lightColor.red, title: `${count(a.stalled)} obras detenidas`,
        text: `Hay obras paralizadas o retrasadas en ${regions === props.catalog.regions.length ? "todas las regiones" : `${count(regions)} de las ${count(props.catalog.regions.length)} regiones`}.`,
        ...millions(a.stalledCost),
      });
    }
    for (const topic of sitdTopics.filter((item) => item.sectors.length && !projectsOf(all.value, item).length)) {
      rows.push({ key: "tema-" + topic.id, color: grayColor, title: topic.id === "economia" ? "Producción y empleo" : topic.label, text: "Todavía no hay obras registradas de este tema en el departamento.", ...none });
    }
    rows.push({ key: "censo", color: grayColor, title: "Población y servicios en los hogares", text: "Aún no hay datos: llegarán con el Censo 2024 del INE.", value: "—", unit: "por incorporar" });
    return rows.slice(0, 4);
  }

  if (level.value === "municipality") {
    for (const project of works.value.filter((item) => item.light === "red").slice(0, 2)) {
      rows.push({ key: "detenida-" + project.id, color: lightColor.red, title: `${project.name}, paralizada`, text: "Esta obra está detenida.", ...millions(project.cost) });
    }
    rows.push(waterRow());
    const absent = [
      { name: "salud", sectors: ["Salud"] }, { name: "educación", sectors: ["Educación"] }, { name: "producción", sectors: ["Producción agropecuaria"] },
    ].filter((item) => !bySectors(all.value, item.sectors).length).map((item) => item.name);
    if (absent.length) {
      const title = listOf(absent);
      rows.push({ key: "temas", color: grayColor, title: title.charAt(0).toLocaleUpperCase("es-BO") + title.slice(1), text: "No hay obras registradas en el municipio.", ...none });
    }
    return rows.slice(0, 4);
  }

  /* Región o provincia. */
  const worst = matrixItems.value.filter((item) => item.advance.light === "red" && item.advance.cost > 60_000_000).sort((x, y) => y.advance.cost - x.advance.cost)[0];
  if (worst) {
    const moving = worst.advance.advancing;
    rows.push({
      key: "peor", color: lightColor.red, title: `${worst.name} recibe mucho, pero avanza poco`,
      text: `Tiene ${mmBs(worst.advance.cost)} millones en obras, pero solo ${count(moving)} de sus ${count(worst.advance.total)} obras ${moving === 1 ? "está" : "están"} en marcha.`,
      ...millions(worst.advance.cost),
    });
  } else if (a.stalled) {
    rows.push({ key: "detenidas", color: lightColor.red, title: `${count(a.stalled)} ${obras(a.stalled)} ${a.stalled === 1 ? "detenida" : "detenidas"}`, text: "Están paralizadas o retrasadas.", ...millions(a.stalledCost) });
  }
  if (withoutWorks.value.length) {
    const n = withoutWorks.value.length;
    rows.push({
      key: "municipios", color: grayColor, title: `${numberWord(n)} ${n === 1 ? "municipio" : "municipios"} sin obras`,
      text: n <= 5 ? `${listOf(withoutWorks.value)} no ${n === 1 ? "tiene" : "tienen"} ninguna obra registrada.` : `Entre ellos ${listOf(withoutWorks.value.slice(0, 4))}.`,
      ...none,
    });
  }
  rows.push(waterRow());
  return rows.slice(0, 4);
});
</script>

<template>
  <div>
    <div v-if="status === 'error'" class="mt-10" role="alert">
      <p class="text-[15px] text-[#3E444D]">No se pudo consultar la información de obras.</p>
      <button type="button" class="mt-2 min-h-10 text-[15px] font-semibold underline" @click="$emit('retry')">Reintentar</button>
    </div>
    <p v-else-if="!scope" class="mt-10 text-[15px] text-[#5E636B]" role="status">Cargando datos…</p>
    <template v-else>
      <header class="mt-12">
        <p class="text-[13px] font-semibold uppercase tracking-[0.16em] text-[#8A6D2B]">{{ eyebrow }}</p>
        <h2 class="mt-3 text-[28px] font-semibold leading-[1.3] text-[#1D2532] sm:text-[34px]">{{ headline }}</h2>
        <p v-if="lede" class="mt-3 text-[16px] leading-relaxed text-[#3E444D]">{{ lede }}</p>
      </header>

      <SitdFigures v-if="figures.length" :items="figures" />

      <template v-if="total">
        <template v-if="whole">
          <SitdAdvanceTable
            v-if="level === 'department'"
            title="¿Cómo avanzan las obras en cada región?"
            lede="Porcentaje de obras de cada región que ya están en marcha o terminadas. Es el mismo color del mapa."
            column="Región"
            :rows="regionRows"
          />
          <SitdWorks v-else-if="level === 'municipality'" :title="`Sus ${count(works.length)} ${obras(works.length)}`" :projects="works" />
          <SitdMatrix v-else :items="matrixItems" />
        </template>
        <template v-else>
          <SitdWorks v-if="level === 'municipality'" :title="`Sus ${count(works.length)} ${obras(works.length)} de ${topic.phrase}`" :projects="works" />
          <SitdBars
            v-else
            :title="level === 'department' ? '¿Cuánto recibe cada región?' : '¿Cuánto recibe cada municipio?'"
            :lede="`Millones de bolivianos en ${topic.works}. Es el mismo tono del mapa: más oscuro, más inversión.`"
            :rows="bars"
          />
        </template>
      </template>

      <SitdMissing :rows="missing" />
    </template>
  </div>
</template>
