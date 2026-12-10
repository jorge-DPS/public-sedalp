<script setup lang="ts">
import type { InvestmentDistributions, InvestmentMetrics, InvestmentPage, InvestmentTerritoryLink, InvestmentTerritoryRow } from "~/types/observatoryInvestment";
import type { TerritoryContext } from "~/types/observatory";
import { formatObservatoryCount, formatObservatoryShare, investmentCostShare, observatoryMoney, observatoryShareWidth } from "~/utils/observatoryMoney";

const props = defineProps<{
  scope: TerritoryContext;
  filters: Record<string, string | number | undefined>;
  distributions?: InvestmentDistributions;
  pending: boolean;
  error: boolean;
  fiscalYear?: number;
  departmentMetrics?: InvestmentMetrics;
  departmentPending: boolean;
  territoryLink?: InvestmentTerritoryLink;
}>();
const emit = defineEmits<{ retry: [] }>();

const dimensions = [
  { id: "institutions", label: "Instituciones" },
  { id: "sectors", label: "Sectores" },
  { id: "project_statuses", label: "Estados" },
  { id: "strategic_axes", label: "Ejes estratégicos" },
  { id: "intervention_types", label: "Tipos de intervención" },
] as const;

type Dimension = (typeof dimensions)[number]["id"] | "territories";
type Measure = "projects" | "cost" | "budget";
const dimension = shallowRef<Dimension>("institutions");
const measure = shallowRef<Measure>("projects");
const territoryPage = shallowRef(1);
const territoryType = shallowRef<"regions" | "provinces" | "municipalities">("regions");
const territoryLevels = { regions: "region", provinces: "province", municipalities: "municipality" } as const;

const chosenTerritoryType = computed(() => props.scope.level === "department" ? territoryType.value : "municipalities");
const { public: { apiBase } } = useRuntimeConfig();
const territoryQuery = computed(() => dimension.value === "territories" && props.scope.level !== "municipality" ? {
  level: chosenTerritoryType.value,
  filters: { ...props.filters, page: territoryPage.value, per_page: 15 },
} : null);
const {
  data: territories, status: territoryStatus, error: territoryError, refresh: reloadTerritories,
} = useLazyAsyncData("observatory-investment-territories:" + props.scope.level + ":" + (props.scope.id ?? "all"), async (_, { signal }) => {
  const query = territoryQuery.value;
  if (!query) return { data: [], meta: { current_page: 1, last_page: 1, total: 0 } };
  return $fetch<InvestmentPage<InvestmentTerritoryRow>>("/public/investment/territories/" + query.level, {
    baseURL: apiBase, signal, query: query.filters, retry: 0, timeout: 15000, headers: { Accept: "application/json" },
  });
}, { watch: [territoryQuery], dedupe: "cancel" });

watch(() => props.filters, () => { territoryPage.value = 1; });
watch(() => props.scope.level, (level) => {
  if (level === "municipality" && dimension.value === "territories") dimension.value = "institutions";
});
watch(() => props.fiscalYear, (year) => {
  if (!year && measure.value === "budget") measure.value = "projects";
});

function measuredValue(metrics: InvestmentMetrics): number | null {
  if (measure.value === "projects") return metrics.project_count;
  const amount = measure.value === "cost" ? metrics.total_cost.known_amount_bob : metrics.annual_budget?.known_amount_bob;
  if (amount == null) return null;
  const value = Number(amount);
  return Number.isFinite(value) ? value : null;
}

const rows = computed(() => {
  if (dimension.value === "territories") return (territories.value?.data ?? []).map(({ territory, metrics }) => ({
    key: territory.id, name: territory.name || "Territorio sin nombre", color: undefined, metrics,
    to: props.territoryLink?.(territoryLevels[chosenTerritoryType.value], territory.id),
    share: investmentCostShare(metrics.total_cost.known_amount_bob, props.departmentMetrics?.total_cost.known_amount_bob),
  }));
  return [...(props.distributions?.[dimension.value] ?? [])]
    .sort((left, right) => (measuredValue(right.metrics) ?? -1) - (measuredValue(left.metrics) ?? -1))
    .map(({ category, metrics }) => ({
      key: category.id ?? "not-registered", name: category.name, color: category.traffic_light, metrics,
      to: undefined, share: null,
    }));
});

const measureLabel = computed(() => ({
  projects: "Número de proyectos publicados",
  cost: "Costo total informado en bolivianos",
  budget: "Presupuesto anual registrado en bolivianos",
})[measure.value]);
const maximum = computed(() => Math.max(1, ...rows.value.map((row) => measuredValue(row.metrics) ?? 0)));
const loading = computed(() => dimension.value === "territories" ? territoryStatus.value === "pending" : props.pending);
const failed = computed(() => dimension.value === "territories" ? !!territoryError.value : props.error);
const trafficColors: Record<string, string> = { red: "#a52637", green: "#357149", yellow: "#a97108", gray: "#68707b" };

function barStyle(metrics: InvestmentMetrics, column: Measure) {
  if (dimension.value === "territories" || measure.value !== column) return undefined;
  const value = measuredValue(metrics);
  return value === null ? undefined : { "--bar-width": value / maximum.value * 100 + "%" };
}

function retry() {
  if (dimension.value === "territories") void reloadTerritories();
  else emit("retry");
}
</script>

<template>
  <section aria-labelledby="investment-breakdown" class="min-w-0 border border-border-soft bg-white">
    <div class="space-y-3 px-4 py-3">
      <div>
        <h3 id="investment-breakdown" class="text-base font-semibold text-heading">Distribución de los proyectos</h3>
        <p class="mt-1 text-sm text-body">{{ dimension === 'territories' ? 'Territorios asociados a los proyectos de la consulta.' : measureLabel + ' por categoría.' }}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <div class="flex flex-col gap-1 text-xs font-semibold text-heading">
          <label for="investment-dimension">Agrupar por</label>
          <select id="investment-dimension" v-model="dimension" class="min-h-11 max-w-full border border-border-soft bg-white px-2 text-sm font-normal" @change="territoryPage = 1">
            <option v-for="entry in dimensions" :key="entry.id" :value="entry.id">{{ entry.label }}</option>
            <option v-if="scope.level !== 'municipality'" value="territories">Territorios</option>
          </select>
        </div>
        <div v-if="dimension === 'territories' && scope.level === 'department'" class="flex flex-col gap-1 text-xs font-semibold text-heading">
          <label for="investment-territory-level">Nivel territorial</label>
          <select id="investment-territory-level" v-model="territoryType" class="min-h-11 max-w-full border border-border-soft bg-white px-2 text-sm font-normal" @change="territoryPage = 1">
            <option value="regions">Regiones</option>
            <option value="provinces">Provincias</option>
            <option value="municipalities">Municipios</option>
          </select>
        </div>
        <div v-if="dimension !== 'territories'" class="flex flex-col gap-1 text-xs font-semibold text-heading">
          <label for="investment-measure">Medida</label>
          <select id="investment-measure" v-model="measure" class="min-h-11 max-w-full border border-border-soft bg-white px-2 text-sm font-normal">
            <option value="projects">Proyectos</option>
            <option value="cost">Costo informado (Bs)</option>
            <option v-if="fiscalYear" value="budget">Presupuesto {{ fiscalYear }} (Bs)</option>
          </select>
        </div>
      </div>
    </div>
    <p v-if="dimension === 'territories'" class="px-4 pb-3 text-xs leading-relaxed text-body">
      Cada costo se compara con el total informado del departamento bajo los mismos filtros. Un proyecto puede figurar en varios territorios, por lo que los porcentajes pueden superponerse. N/D indica que falta un costo informado o que el total de referencia es cero.
    </p>
    <p v-if="loading" role="status" class="p-4 text-sm text-body">Consultando la distribución…</p>
    <div v-else-if="failed" class="border-t border-border-soft p-4 text-sm" role="alert">
      No se pudo obtener la distribución. <button type="button" class="min-h-10 font-semibold underline" @click="retry">Reintentar</button>
    </div>
    <p v-else-if="!rows.length" class="border-t border-border-soft p-4 text-sm text-body">No hay datos publicados para este criterio.</p>
    <template v-else>
      <div class="max-w-full overflow-x-auto focus-visible:outline-offset-[-3px]" tabindex="0" role="region" aria-label="Tabla de distribución de proyectos">
        <table class="w-full border-collapse text-left text-sm" :class="fiscalYear ? 'min-w-[31rem]' : 'min-w-[24rem]'">
          <thead class="bg-surface-soft text-heading">
            <tr>
              <th class="p-3" scope="col">{{ dimension === "territories" ? "Territorio" : "Categoría" }}</th>
              <th class="p-3 text-right" scope="col">Proyectos</th>
              <th class="p-3 text-right" scope="col">Costo informado</th>
              <th v-if="dimension === 'territories'" class="min-w-32 p-3 text-right" scope="col">Participación departamental</th>
              <th v-if="fiscalYear" class="p-3 text-right" scope="col">Presupuesto {{ fiscalYear }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.key" class="border-b border-border-soft">
              <th scope="row" class="p-3 font-medium text-heading">
                <span v-if="row.color && trafficColors[row.color]" class="me-1 inline-block size-2 rounded-full" :style="{ backgroundColor: trafficColors[row.color] }" aria-hidden="true" />
                <NuxtLink v-if="row.to" :to="row.to" no-prefetch class="underline underline-offset-3">{{ row.name }}</NuxtLink>
                <template v-else>{{ row.name }}</template>
              </th>
              <td class="measure-cell p-3 text-right tabular-nums text-heading" :style="barStyle(row.metrics, 'projects')">
                {{ formatObservatoryCount(row.metrics.project_count) }}
              </td>
              <td class="measure-cell whitespace-nowrap p-3 text-right tabular-nums" :style="barStyle(row.metrics, 'cost')">{{ observatoryMoney(row.metrics.total_cost.known_amount_bob) }}</td>
              <td v-if="dimension === 'territories'" class="p-3 text-right tabular-nums">
                {{ departmentPending ? '…' : formatObservatoryShare(row.share) }}
                <span v-if="row.share !== null" aria-hidden="true" class="mt-1 block h-1 overflow-hidden bg-surface-soft">
                  <span class="block h-full bg-[#397d78]" :style="{ width: observatoryShareWidth(row.share) + '%' }" />
                </span>
              </td>
              <td v-if="fiscalYear" class="measure-cell whitespace-nowrap p-3 text-right tabular-nums" :style="barStyle(row.metrics, 'budget')">{{ observatoryMoney(row.metrics.annual_budget?.known_amount_bob) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav v-if="dimension === 'territories' && (territories?.meta.last_page ?? 1) > 1" class="flex flex-wrap items-center gap-3 p-3 text-sm" aria-label="Páginas de distribución territorial">
        <button type="button" class="min-h-10 border border-border-soft px-3 disabled:opacity-45" :disabled="territoryPage <= 1" @click="territoryPage--">Anterior</button>
        <span>Página {{ territories?.meta.current_page }} de {{ territories?.meta.last_page }}</span>
        <button type="button" class="min-h-10 border border-border-soft px-3 disabled:opacity-45" :disabled="territoryPage >= (territories?.meta.last_page ?? 1)" @click="territoryPage++">Siguiente</button>
      </nav>
    </template>
  </section>
</template>

<style scoped>
.measure-cell[style]::after {
  display: block;
  inline-size: var(--bar-width, 0%);
  block-size: 0.25rem;
  margin-block-start: 0.25rem;
  background-color: #397d78;
  content: "";
}
</style>
