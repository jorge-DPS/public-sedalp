<script setup lang="ts">
import type { ApexOptions } from "apexcharts";
import type { ChartTokens, ChartTooltip } from "~/utils/chartTokens";

/** Base de los gráficos ApexCharts del SITD: colores y letra del portal, tooltip propio y movimiento reducido. El alto lo pone el contenedor. */
const props = defineProps<{
  type: "bar" | "line" | "donut";
  series: ApexOptions["series"];
  /** Recibe los colores del tema: ningún gráfico escribe colores propios. */
  options: (tokens: ChartTokens) => ApexOptions;
  description: string;
  /** Recibe el punto y su serie. */
  tooltip: (index: number, series: number) => ChartTooltip | undefined;
}>();
const emit = defineEmits<{ select: [index: number] }>();

/* Tailwind solo publica los colores que alguna clase usa: antes de agregar uno aquí, comprobar que llega al navegador. */
const styles = getComputedStyle(document.documentElement);
const token = (name: string) => styles.getPropertyValue(`--color-${name}`).trim();
const tokens: ChartTokens = {
  navy: token("brand-navy"), copper: token("brand-copper"), steel: token("simred-steel"), slate: token("simred-slate"), sand: token("simred-sand"), body: token("body"), white: token("white"),
};

const motion = matchMedia("(prefers-reduced-motion: reduce)");
const still = ref(motion.matches);
const update = () => { still.value = motion.matches; };
motion.addEventListener("change", update);
onBeforeUnmount(() => motion.removeEventListener("change", update));

const escape = (text: string) => text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
/** En el anillo, ApexCharts llama «serie» a cada parte. */
function html({ seriesIndex, dataPointIndex }: { seriesIndex: number; dataPointIndex: number }): string {
  const content = props.tooltip(props.type === "donut" ? seriesIndex : dataPointIndex, seriesIndex);
  return content ? `<div class="sitd-tip"><b>${escape(content.title)}</b>${content.lines.map((line) => `<span>${escape(line)}</span>`).join("")}</div>` : "";
}

const full = computed<ApexOptions>(() => {
  const own = props.options(tokens);
  return {
    legend: { show: false },
    fill: { opacity: 1 },
    grid: { show: false, padding: { top: 0, right: 0, bottom: 0, left: 0 } },
    states: { active: { filter: { type: "none" } }, hover: { filter: { type: "none" } } },
    ...own,
    chart: {
      type: props.type, fontFamily: getComputedStyle(document.body).fontFamily, foreColor: tokens.body, parentHeightOffset: 0,
      toolbar: { show: false }, zoom: { enabled: false }, selection: { enabled: false },
      animations: { enabled: !still.value, speed: 500, animateGradually: { enabled: false }, dynamicAnimation: { enabled: !still.value, speed: 400 } },
      ...own.chart,
    },
    tooltip: { custom: html, ...own.tooltip },
  };
});
const choose = (_event: unknown, _chart: unknown, { dataPointIndex }: { dataPointIndex: number }) => emit("select", dataPointIndex);
</script>

<template>
  <div class="sitd-apex h-full" role="img" :aria-label="description">
    <ApexChart :type="type" :series="series" :options="full" height="100%" @data-point-selection="choose" />
  </div>
</template>

<style>
.sitd-apex .apexcharts-tooltip.apexcharts-theme-light {
  border: 0;
  border-radius: 0.375rem;
  background: var(--color-brand-navy);
  box-shadow: none;
  color: #fff;
}

.sitd-tip {
  display: grid;
  gap: 0.25rem;
  padding: 0.625rem 0.875rem;
  font-size: 13px;
  line-height: 1.375;
  font-variant-numeric: tabular-nums;
}

.sitd-tip b {
  font-weight: 600;
}
</style>
