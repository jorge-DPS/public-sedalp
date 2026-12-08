<script setup lang="ts">
import type { InvestmentDistributions, InvestmentPage, InvestmentTerritoryRow } from "~/types/observatoryInvestment";
import type { TerritoryContext } from "~/types/observatory";
import { formatObservatoryCount, observatoryMoney } from "~/utils/observatoryMoney";

const props = defineProps<{
  scope: TerritoryContext;
  filters: Record<string, string | number | undefined>;
  distributions?: InvestmentDistributions;
  pending: boolean;
  error: boolean;
  fiscalYear?: number;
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
const dimension = shallowRef<Dimension>("institutions");
const territoryPage = shallowRef(1);
const territoryType = shallowRef<"regions" | "provinces" | "municipalities">("regions");

const chosenTerritoryType = computed(() => props.scope.level === "department" ? territoryType.value : "municipalities");
const { public: { apiBase } } = useRuntimeConfig();
const territoryQuery = computed(() => dimension.value === "territories" && props.scope.level !== "municipality" ? {
  level: chosenTerritoryType.value,
  filters: { ...props.filters, page: territoryPage.value, per_page: 15 },
} : null);
const {
  data: territories, status: territoryStatus, error: territoryError, refresh: reloadTerritories,
} = useLazyAsyncData("observatory-investment-territories", async (_, { signal }) => {
  const query = territoryQuery.value;
  if (!query) return { data: [], meta: { current_page: 1, last_page: 1, total: 0 } };
  return $fetch<InvestmentPage<InvestmentTerritoryRow>>("/public/investment/territories/" + query.level, {
    baseURL: apiBase, signal, query: query.filters, retry: 0, timeout: 15000, headers: { Accept: "application/json" },
  });
}, { watch: [territoryQuery] });

watch(() => props.filters, () => { territoryPage.value = 1; });
watch(() => props.scope.level, (level) => {
  if (level === "municipality" && dimension.value === "territories") dimension.value = "institutions";
});

const rows = computed(() => {
  if (dimension.value === "territories") return (territories.value?.data ?? []).map(({ territory, metrics }) => ({
    key: territory.id, name: territory.name || "Territorio sin nombre", color: undefined, metrics,
  }));
  return [...(props.distributions?.[dimension.value] ?? [])]
    .sort((left, right) => right.metrics.project_count - left.metrics.project_count)
    .map(({ category, metrics }) => ({
      key: category.id ?? "not-registered", name: category.name, color: category.traffic_light, metrics,
    }));
});

const maxCount = computed(() => Math.max(1, ...rows.value.map((row) => row.metrics.project_count)));
const loading = computed(() => dimension.value === "territories" ? territoryStatus.value === "pending" : props.pending);
const failed = computed(() => dimension.value === "territories" ? !!territoryError.value : props.error);
const trafficColors: Record<string, string> = { red: "#a52637", green: "#357149", yellow: "#a97108", gray: "#68707b" };

function retry() {
  if (dimension.value === "territories") void reloadTerritories();
  else emit("retry");
}
</script>

<template>
  <section aria-labelledby="investment-breakdown" class="border-t border-border-soft pt-5">
    <div class="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h3 id="investment-breakdown" class="text-lg font-semibold text-heading">Distribución de los proyectos</h3>
        <p class="mt-1 text-sm text-body">Proyectos publicados y costo total informado por categoría.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <div class="flex flex-col gap-1 text-xs font-semibold text-heading">
          <label for="investment-dimension">Agrupar por</label>
          <select id="investment-dimension" v-model="dimension" class="min-h-10 max-w-full border border-border-soft bg-white px-2 text-sm" @change="territoryPage = 1">
            <option v-for="entry in dimensions" :key="entry.id" :value="entry.id">{{ entry.label }}</option>
            <option v-if="scope.level !== 'municipality'" value="territories">Territorios</option>
          </select>
        </div>
        <div v-if="dimension === 'territories' && scope.level === 'department'" class="flex flex-col gap-1 text-xs font-semibold text-heading">
          <label for="investment-territory-level">Nivel territorial</label>
          <select id="investment-territory-level" v-model="territoryType" class="min-h-10 max-w-full border border-border-soft bg-white px-2 text-sm" @change="territoryPage = 1">
            <option value="regions">Regiones</option>
            <option value="provinces">Provincias</option>
            <option value="municipalities">Municipios</option>
          </select>
        </div>
      </div>
    </div>
    <p v-if="dimension === 'territories'" class="mb-3 text-xs leading-relaxed text-body">
      Un proyecto puede aparecer en más de un territorio. Las filas no se suman para obtener el total.
    </p>
    <p v-if="loading" role="status" class="py-4 text-sm text-body">Consultando la distribución…</p>
    <div v-else-if="failed" class="border-y border-border-soft py-3 text-sm" role="alert">
      No se pudo obtener la distribución. <button type="button" class="min-h-10 font-semibold underline" @click="retry">Reintentar</button>
    </div>
    <p v-else-if="!rows.length" class="border-y border-border-soft py-3 text-sm text-body">No hay datos publicados para este criterio.</p>
    <template v-else>
      <div class="overflow-x-auto" tabindex="0" role="region" aria-label="Tabla de distribución de proyectos">
        <table class="w-full min-w-[32rem] border-collapse text-left text-sm">
          <thead class="bg-surface-soft text-heading">
            <tr>
              <th class="p-3" scope="col">{{ dimension === "territories" ? "Territorio" : "Categoría" }}</th>
              <th class="min-w-32 p-3" scope="col">Proyectos</th>
              <th class="p-3 text-right" scope="col">Costo informado</th>
              <th v-if="fiscalYear" class="p-3 text-right" scope="col">Presupuesto {{ fiscalYear }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="row.key" class="border-b border-border-soft">
              <th scope="row" class="p-3 font-medium text-heading">
                <span v-if="row.color && trafficColors[row.color]" class="me-1 inline-block size-2 rounded-full" :style="{ backgroundColor: trafficColors[row.color] }" aria-hidden="true" />
                {{ row.name }}
              </th>
              <td class="p-3 tabular-nums text-heading">
                {{ formatObservatoryCount(row.metrics.project_count) }}
                <span class="mt-1 block h-1.5 bg-brand-cream" aria-hidden="true">
                  <span class="block h-full bg-brand-copper-dark" :style="{ width: row.metrics.project_count / maxCount * 100 + '%' }" />
                </span>
              </td>
              <td class="whitespace-nowrap p-3 text-right tabular-nums">{{ observatoryMoney(row.metrics.total_cost.known_amount_bob) }}</td>
              <td v-if="fiscalYear" class="whitespace-nowrap p-3 text-right tabular-nums">{{ observatoryMoney(row.metrics.annual_budget?.known_amount_bob) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav v-if="dimension === 'territories' && (territories?.meta.last_page ?? 1) > 1" class="mt-3 flex flex-wrap items-center gap-3 text-sm" aria-label="Páginas de distribución territorial">
        <button type="button" class="min-h-10 border border-border-soft px-3 disabled:opacity-45" :disabled="territoryPage <= 1" @click="territoryPage--">Anterior</button>
        <span>Página {{ territories?.meta.current_page }} de {{ territories?.meta.last_page }}</span>
        <button type="button" class="min-h-10 border border-border-soft px-3 disabled:opacity-45" :disabled="territoryPage >= (territories?.meta.last_page ?? 1)" @click="territoryPage++">Siguiente</button>
      </nav>
    </template>
  </section>
</template>
