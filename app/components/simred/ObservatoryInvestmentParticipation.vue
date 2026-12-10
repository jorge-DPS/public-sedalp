<script setup lang="ts">
import type { Municipality, TerritoryContext } from "~/types/observatory";
import type { InvestmentEnvelope, InvestmentMetrics, InvestmentTerritoryLink } from "~/types/observatoryInvestment";
import { formatObservatoryCount, formatObservatoryShare, investmentCostShare, investmentCountShare, observatoryMoney, observatoryShareWidth } from "~/utils/observatoryMoney";

const props = defineProps<{
  scope: TerritoryContext;
  municipality?: Municipality;
  territoryMetrics?: InvestmentMetrics;
  departmentMetrics?: InvestmentMetrics;
  filters: Record<string, string | number | undefined>;
  activeFilters: string;
  fiscalYear?: number;
  pending: boolean;
  failed: boolean;
  territoryLink?: InvestmentTerritoryLink;
}>();
const emit = defineEmits<{ retry: [] }>();
const { public: { apiBase } } = useRuntimeConfig();

const costShare = computed(() => investmentCostShare(
  props.territoryMetrics?.total_cost.known_amount_bob, props.departmentMetrics?.total_cost.known_amount_bob,
));
const countShare = computed(() => investmentCountShare(
  props.territoryMetrics?.project_count, props.departmentMetrics?.project_count,
));
const budgetShare = computed(() => investmentCostShare(
  props.territoryMetrics?.annual_budget?.known_amount_bob, props.departmentMetrics?.annual_budget?.known_amount_bob,
));
const unknownCosts = computed(() => (props.territoryMetrics?.total_cost.unknown_count ?? 0)
  + (props.departmentMetrics?.total_cost.unknown_count ?? 0) > 0);

interface RelatedTerritory {
  level: "region" | "province";
  id: number;
  name: string;
}
const parents = computed(() => {
  const rows: RelatedTerritory[] = [];
  if (props.scope.level !== "municipality") return rows;
  const region = props.municipality?.region;
  const province = props.municipality?.province;
  if (region) rows.push({ level: "region", id: region.id, name: region.name });
  if (province) rows.push({ level: "province", id: province.id, name: province.name });
  return rows;
});
const showParents = shallowRef(false);
const parentTotalsQuery = computed(() => showParents.value && parents.value.length ? {
  parents: parents.value, filters: props.filters,
} : null);
const { data: parentTotals, status: parentStatus, refresh: retryParents } = useLazyAsyncData(
  "observatory-investment-parents:" + props.scope.level + ":" + (props.scope.id ?? "all"),
  async (_, { signal }) => {
    const request = parentTotalsQuery.value;
    if (!request) return [];
    return Promise.all(request.parents.map(async (parent) => {
      try {
        const { data } = await $fetch<InvestmentEnvelope<InvestmentMetrics>>("/public/investment/dashboard", {
          baseURL: apiBase, query: { ...request.filters, [parent.level + "_id"]: parent.id },
          headers: { Accept: "application/json" }, signal, retry: 0, timeout: 15000,
        });
        return { ...parent, metrics: data, failed: false };
      } catch (error) {
        if (signal.aborted) throw error;
        return { ...parent, metrics: undefined, failed: true };
      }
    }));
  },
  { watch: [parentTotalsQuery], dedupe: "cancel" },
);
const parentShares = computed(() => (parentTotals.value ?? []).map((parent) => ({
  ...parent,
  share: investmentCostShare(props.territoryMetrics?.total_cost.known_amount_bob, parent.metrics?.total_cost.known_amount_bob),
})));

function toggleParents(event: Event) {
  if (event.currentTarget instanceof HTMLDetailsElement) showParents.value = event.currentTarget.open;
}
</script>

<template>
  <section aria-labelledby="investment-participation" class="min-w-0 border border-border-soft bg-white p-4">
    <h3 id="investment-participation" class="text-base font-semibold leading-snug text-heading">¿Cuánto representa este territorio respecto a La Paz?</h3>
    <p class="mt-1 text-xs leading-relaxed text-body">
      {{ activeFilters ? "Consulta filtrada · " + activeFilters : "Consulta general de proyectos publicados" }}
    </p>
    <p v-if="pending" class="mt-3 text-sm" role="status">Calculando la participación territorial…</p>
    <div v-else class="mt-3 space-y-3 border-t border-border-soft pt-3">
      <dl class="grid gap-3 @min-[30rem]:grid-cols-2">
        <div class="min-w-0">
          <dt class="text-xs text-body">Costo informado de {{ scope.name }}</dt>
          <dd class="mt-1 text-base font-semibold wrap-anywhere tabular-nums text-heading">{{ observatoryMoney(territoryMetrics?.total_cost.known_amount_bob) }}</dd>
        </div>
        <div class="min-w-0">
          <dt class="text-xs text-body">{{ activeFilters ? "Total departamental filtrado" : "Costo total del departamento" }}</dt>
          <dd class="mt-1 text-base font-semibold wrap-anywhere tabular-nums text-heading">{{ observatoryMoney(departmentMetrics?.total_cost.known_amount_bob) }}</dd>
        </div>
      </dl>
      <div>
        <div class="flex flex-wrap items-baseline justify-between gap-x-3">
          <p class="text-sm font-semibold text-heading">Participación en el costo total informado</p>
          <p class="text-xl font-semibold tabular-nums text-heading">{{ formatObservatoryShare(costShare) }}</p>
        </div>
        <div v-if="costShare !== null" class="mt-1.5 h-2 overflow-hidden bg-surface-soft" aria-hidden="true">
          <div class="h-full bg-[#397d78]" :style="{ width: observatoryShareWidth(costShare) + '%' }" />
        </div>
        <p v-if="failed" class="mt-2 text-xs text-body" role="alert">
          No se pudo consultar uno de los totales. <button type="button" class="min-h-10 font-semibold underline" @click="emit('retry')">Reintentar</button>
        </p>
        <p v-else-if="costShare === null" class="mt-2 text-xs leading-relaxed text-body">
          N/D indica que falta un costo informado o que el monto departamental de la consulta es cero.
        </p>
        <p v-else class="mt-2 text-xs leading-relaxed text-body">
          Los proyectos asociados a {{ scope.name }} representan el {{ formatObservatoryShare(costShare) }} del costo informado de los proyectos publicados del departamento para esta consulta.
          <span v-if="unknownCosts">El porcentaje considera únicamente los montos conocidos.</span>
        </p>
      </div>
      <dl class="space-y-2 border-t border-border-soft pt-3 text-xs text-body">
        <div class="flex flex-wrap items-baseline justify-between gap-x-3">
          <dt>Cantidad de proyectos del territorio respecto al departamento</dt>
          <dd class="font-semibold tabular-nums text-heading">
            {{ formatObservatoryShare(countShare) }}
            <span v-if="territoryMetrics && departmentMetrics" class="font-normal">
              ({{ formatObservatoryCount(territoryMetrics.project_count) }} de {{ formatObservatoryCount(departmentMetrics.project_count) }})
            </span>
          </dd>
        </div>
        <div v-if="fiscalYear">
          <dt class="font-medium">Presupuesto registrado en {{ fiscalYear }} respecto al departamento</dt>
          <dd class="mt-1 font-semibold tabular-nums text-heading">{{ formatObservatoryShare(budgetShare) }}</dd>
          <dd class="mt-1 grid gap-1 @min-[30rem]:grid-cols-2">
            <span>{{ scope.name }} · {{ observatoryMoney(territoryMetrics?.annual_budget?.known_amount_bob) }}</span>
            <span>Departamento · {{ observatoryMoney(departmentMetrics?.annual_budget?.known_amount_bob) }}</span>
          </dd>
          <dd v-if="budgetShare === null" class="mt-1">
            Falta un monto presupuestario registrado o el presupuesto departamental disponible para esta gestión es cero.
          </dd>
        </div>
      </dl>
    </div>
    <details v-if="parents.length" class="mt-3 border-t border-border-soft pt-2" @toggle="toggleParents">
      <summary class="cursor-pointer py-2 text-sm font-medium text-heading">Comparar con su región o provincia</summary>
      <p v-if="parentStatus === 'pending' || pending" class="py-2 text-xs" role="status">Consultando los territorios de referencia…</p>
      <template v-else>
        <ul class="divide-y divide-border-soft text-sm text-body">
          <li v-for="parent in parentShares" :key="parent.level" class="py-3">
            <div class="flex flex-wrap items-baseline justify-between gap-x-3">
              <div class="min-w-0">
                <p class="text-xs">Respecto a {{ parent.level === "region" ? "la región" : "la provincia" }}</p>
                <NuxtLink v-if="territoryLink" :to="territoryLink(parent.level, parent.id)" class="font-semibold text-heading underline underline-offset-3">{{ parent.name }}</NuxtLink>
                <p v-else class="font-semibold text-heading">{{ parent.name }}</p>
              </div>
              <p class="font-semibold tabular-nums text-heading">{{ formatObservatoryShare(parent.share) }}</p>
            </div>
            <p class="mt-1 text-xs">Costo del territorio de referencia · {{ observatoryMoney(parent.metrics?.total_cost.known_amount_bob) }}</p>
            <div v-if="parent.share !== null" class="mt-1.5 h-1.5 overflow-hidden bg-surface-soft" aria-hidden="true">
              <div class="h-full bg-[#65849d]" :style="{ width: observatoryShareWidth(parent.share) + '%' }" />
            </div>
          </li>
        </ul>
        <button v-if="parentShares.some((row) => row.failed)" type="button" class="min-h-10 text-xs font-semibold underline" @click="retryParents()">Reintentar comparación</button>
      </template>
    </details>
    <p class="mt-3 border-t border-border-soft pt-2 text-xs leading-relaxed text-body">
      Fuente: cartera publicada de SIMRED. Un mismo proyecto puede beneficiar a varios territorios. Los porcentajes territoriales pueden superponerse.
    </p>
  </section>
</template>
