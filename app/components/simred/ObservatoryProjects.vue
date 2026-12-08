<script setup lang="ts">
import type { TerritoryContext } from "~/types/observatory";
import type {
  InvestmentCategory, InvestmentDistributions, InvestmentEnvelope,
  InvestmentMetrics, InvestmentPage, PublicInvestmentProject,
} from "~/types/observatoryInvestment";
import { formatObservatoryCount, observatoryMoney } from "~/utils/observatoryMoney";

const props = defineProps<{ scope: TerritoryContext }>();
const selection = reactive({ institution: "", sector: "", status: "", sourceYear: "", fiscalYear: "", search: "" });
const applied = shallowRef<Record<string, string | number | undefined>>({});
const page = shallowRef(1);
const route = useRoute();
const { public: { apiBase } } = useRuntimeConfig();

const territory = computed(() => props.scope.id !== null && props.scope.level !== "department"
  ? { [props.scope.level + "_id"]: props.scope.id }
  : {});
const filters = computed(() => ({ ...territory.value, ...applied.value }));
const listQuery = computed(() => ({ ...filters.value, page: page.value, per_page: 12 }));
const scopedDistributions = computed(() => Object.keys(filters.value).length > 0);
const fiscalYear = computed(() => Number(applied.value.fiscal_year) || undefined);
const environment = { baseURL: apiBase, timeout: 15000, retry: 0, headers: { Accept: "application/json" } };

const { data: institutions } = useApi<InvestmentEnvelope<(InvestmentCategory & { id: number })[]>>("/public/investment/institutions", {
  key: "observatory-investment-institutions", lazy: true, retry: 0,
});
const {
  data: baseDistributions, status: baseStatus, error: baseError, refresh: reloadBase,
} = useApi<InvestmentEnvelope<InvestmentDistributions>>("/public/investment/distributions", {
  key: "observatory-investment-catalog", lazy: true, retry: 0,
});
const {
  data: filteredDistributions, status: distributionStatus, error: distributionError, refresh: reloadDistribution,
} = useLazyAsyncData<InvestmentEnvelope<InvestmentDistributions | null>>("observatory-investment-distribution", (_, { signal }) => {
  if (!scopedDistributions.value) return Promise.resolve({ data: null });
  return $fetch<InvestmentEnvelope<InvestmentDistributions>>("/public/investment/distributions", {
    ...environment, query: filters.value, signal,
  });
}, { watch: [filters] });
const {
  data: summaryResponse, status: summaryStatus, error: summaryError, refresh: reloadSummary,
} = useApi<InvestmentEnvelope<InvestmentMetrics>>("/public/investment/dashboard", {
  key: "observatory-investment-summary", query: filters, lazy: true, retry: 0,
});
const {
  data: projectPage, status: listStatus, error: listError, refresh: reloadList,
} = useApi<InvestmentPage<PublicInvestmentProject>>("/public/investment/projects", {
  key: "observatory-investment-projects", query: listQuery, lazy: true, retry: 0,
});

const summary = computed(() => summaryResponse.value?.data);
const breakdown = computed(() => scopedDistributions.value
  ? filteredDistributions.value?.data ?? undefined
  : baseDistributions.value?.data);
const breakdownPending = computed(() => scopedDistributions.value
  ? distributionStatus.value === "pending" : baseStatus.value === "pending");
const breakdownFailed = computed(() => scopedDistributions.value
  ? !!distributionError.value : !!baseError.value);
const publishedSectors = computed(() => baseDistributions.value?.data.sectors.filter(({ category }) => category.id !== null) ?? []);
const publishedStatuses = computed(() => baseDistributions.value?.data.project_statuses.filter(({ category }) => category.id !== null) ?? []);

const projectId = computed(() => {
  const value = route.query.proyecto;
  const number = typeof value === "string" && /^[1-9]\d*$/.test(value) ? Number(value) : NaN;
  return Number.isSafeInteger(number) ? number : undefined;
});
const detailQuery = computed(() => ({ ...territory.value, fiscal_year: fiscalYear.value }));
const {
  data: projectResponse, status: detailStatus, error: detailError, refresh: reloadDetail,
} = useLazyAsyncData<InvestmentEnvelope<PublicInvestmentProject | null>>("observatory-investment-project-detail", (_, { signal }) => {
  if (!projectId.value) return Promise.resolve({ data: null });
  return $fetch<InvestmentEnvelope<PublicInvestmentProject>>(
    "/public/investment/projects/" + projectId.value,
    { ...environment, query: detailQuery.value, signal },
  );
}, { watch: [projectId, detailQuery] });
const project = computed(() => projectResponse.value?.data?.id === projectId.value ? projectResponse.value?.data : null);
const detailHeading = useTemplateRef<HTMLElement>("detailHeading");
const annualBudget = computed(() => summary.value?.annual_budget);

function projectLink(id?: number) {
  const query = { ...route.query };
  if (id === undefined) delete query.proyecto;
  else query.proyecto = String(id);
  return { path: route.path, query };
}

function applyFilters() {
  page.value = 1;
  const search = selection.search.trim();
  applied.value = Object.fromEntries(Object.entries({
    institution_id: selection.institution,
    sector_id: selection.sector,
    project_status_id: selection.status,
    source_year: selection.sourceYear,
    fiscal_year: selection.fiscalYear,
    search,
  }).filter(([, value]) => value !== ""));
}
function clearFilters() {
  Object.assign(selection, { institution: "", sector: "", status: "", sourceYear: "", fiscalYear: "", search: "" });
  applyFilters();
}

watch(territory, () => { page.value = 1; });
watch(projectId, (id) => {
  if (id !== undefined) nextTick(() => detailHeading.value?.focus());
}, { flush: "post" });
</script>

<template>
  <section aria-labelledby="investment-title" class="min-w-0 space-y-6 pb-8 text-body">
    <header>
      <h2 id="investment-title" class="text-xl font-semibold text-heading">Cartera de proyectos</h2>
      <p class="mt-2 text-sm leading-relaxed">
        Cartera publicada para {{ scope.name }}. El costo informado corresponde al proyecto completo. La gestión presupuestaria consulta el presupuesto registrado para ese año.
      </p>
    </header>

    <form aria-label="Filtros de proyectos" class="border-y border-border-soft py-4" @submit.prevent="applyFilters">
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <div class="min-w-0 text-xs font-semibold text-heading">
          <label for="investment-institution">Institución</label>
          <select id="investment-institution" v-model="selection.institution" class="mt-1 block min-h-11 w-full border border-border-soft bg-white px-2 text-sm font-normal">
            <option value="">Todas las instituciones</option>
            <option v-for="item in institutions?.data" :key="item.id" :value="item.id">{{ item.code ? item.code + " · " + item.name : item.name }}</option>
          </select>
        </div>
        <div class="min-w-0 text-xs font-semibold text-heading">
          <label for="investment-sector">Sector</label>
          <select id="investment-sector" v-model="selection.sector" class="mt-1 block min-h-11 w-full border border-border-soft bg-white px-2 text-sm font-normal">
            <option value="">Todos los sectores</option>
            <option v-for="row in publishedSectors" :key="row.category.id ?? row.category.name" :value="row.category.id">{{ row.category.name }}</option>
          </select>
        </div>
        <div class="min-w-0 text-xs font-semibold text-heading">
          <label for="investment-status">Estado del proyecto</label>
          <select id="investment-status" v-model="selection.status" class="mt-1 block min-h-11 w-full border border-border-soft bg-white px-2 text-sm font-normal">
            <option value="">Todos los estados</option>
            <option v-for="row in publishedStatuses" :key="row.category.id ?? row.category.name" :value="row.category.id">{{ row.category.name }}</option>
          </select>
        </div>
        <label class="min-w-0 text-xs font-semibold text-heading">
          Gestión presupuestaria
          <input v-model="selection.fiscalYear" type="number" inputmode="numeric" min="1900" max="2100" placeholder="Cualquier gestión" class="mt-1 block min-h-11 w-full border border-border-soft bg-white px-2 text-sm font-normal">
        </label>
        <label class="min-w-0 text-xs font-semibold text-heading">
          Año de la fuente
          <input v-model="selection.sourceYear" type="number" inputmode="numeric" min="1900" max="2100" placeholder="Cualquier año" class="mt-1 block min-h-11 w-full border border-border-soft bg-white px-2 text-sm font-normal">
        </label>
        <label class="min-w-0 text-xs font-semibold text-heading">
          Nombre o código
          <input v-model="selection.search" type="search" maxlength="150" class="mt-1 block min-h-11 w-full border border-border-soft bg-white px-2 text-sm font-normal">
        </label>
      </div>
      <div class="mt-3 flex flex-wrap gap-2 text-sm">
        <button type="submit" class="min-h-11 rounded-button bg-brand-navy px-4 font-semibold text-white hover:bg-sedalp-green-dark">Aplicar filtros</button>
        <button type="button" class="min-h-11 px-3 text-heading underline underline-offset-4" @click="clearFilters">Limpiar filtros</button>
      </div>
    </form>

    <div v-if="projectId" class="border-y border-border-soft bg-surface-soft p-4 sm:p-5">
      <h3 ref="detailHeading" tabindex="-1" class="text-lg font-semibold text-heading">Detalle del proyecto</h3>
      <p v-if="detailStatus === 'pending'" role="status" class="mt-2 text-sm">Consultando el proyecto…</p>
      <div v-else-if="detailError" role="alert" class="mt-2 text-sm">
        <p>{{ detailError.statusCode === 404 ? "El proyecto no está publicado para este territorio." : "No se pudo consultar el proyecto." }}</p>
        <button v-if="detailError.statusCode !== 404" type="button" class="min-h-10 font-semibold underline" @click="reloadDetail()">Reintentar detalle</button>
      </div>
      <template v-else-if="project">
        <p class="mt-3 break-words text-lg font-semibold text-heading">{{ project.name }}</p>
        <dl class="mt-3 grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-3">
          <div><dt class="font-semibold">Código de la fuente</dt><dd>{{ project.source_code || "N/D" }}</dd></div>
          <div><dt class="font-semibold">Año de la fuente</dt><dd>{{ project.source_year ?? "N/D" }}</dd></div>
          <div><dt class="font-semibold">Institución</dt><dd>{{ project.institution.name }}</dd></div>
          <div><dt class="font-semibold">Unidad ejecutora</dt><dd>{{ project.executing_unit || "N/D" }}</dd></div>
          <div><dt class="font-semibold">Estado</dt><dd>{{ project.project_status?.name ?? "N/D" }}</dd></div>
          <div><dt class="font-semibold">Sector</dt><dd>{{ project.sector?.name ?? "N/D" }}</dd></div>
          <div><dt class="font-semibold">Eje estratégico</dt><dd>{{ project.strategic_axis?.name ?? "N/D" }}</dd></div>
          <div><dt class="font-semibold">Tipo de intervención</dt><dd>{{ project.intervention_type?.name ?? "N/D" }}</dd></div>
          <div><dt class="font-semibold">Alcance territorial</dt><dd>{{ project.territorial_scope || "N/D" }}</dd></div>
          <div><dt class="font-semibold">Municipios</dt><dd>{{ project.municipalities.map((item) => item.name).join(", ") || "N/D" }}</dd></div>
          <div><dt class="font-semibold">Provincias</dt><dd>{{ project.provinces.map((item) => item.name).join(", ") || "N/D" }}</dd></div>
          <div><dt class="font-semibold">Costo total informado</dt><dd>{{ observatoryMoney(project.total_cost_bob) }}</dd></div>
          <div>
            <dt class="font-semibold">Presupuesto de la gestión{{ fiscalYear ? ' ' + fiscalYear : '' }}</dt>
            <dd>{{ !fiscalYear ? "Selecciona una gestión presupuestaria" : !project.annual_budget?.recorded ? "Sin registro para esta gestión" : observatoryMoney(project.annual_budget.amount_bob) }}</dd>
          </div>
        </dl>
      </template>
      <NuxtLink :to="projectLink()" class="mt-3 inline-flex min-h-10 items-center text-sm font-semibold text-heading underline">Cerrar detalle</NuxtLink>
    </div>

    <section aria-labelledby="investment-totals">
      <h3 id="investment-totals" class="text-lg font-semibold text-heading">Resultados de la consulta</h3>
      <p v-if="summaryStatus === 'pending'" class="py-4 text-sm" role="status">Consultando los totales…</p>
      <div v-else-if="summaryError" class="py-3 text-sm" role="alert">
        No se pudieron consultar los totales. <button type="button" class="min-h-10 font-semibold underline" @click="reloadSummary()">Reintentar</button>
      </div>
      <template v-else-if="summary">
        <dl class="mt-3 grid gap-4 border-y border-border-soft py-4 sm:grid-cols-2 xl:grid-cols-3">
          <div>
            <dt class="text-sm font-medium text-heading">Proyectos publicados</dt>
            <dd class="mt-1 text-xl font-semibold tabular-nums text-heading">{{ formatObservatoryCount(summary.project_count) }}</dd>
          </div>
          <div>
            <dt class="text-sm font-medium text-heading">Costo total informado</dt>
            <dd class="mt-1 text-xl font-semibold tabular-nums text-heading">{{ observatoryMoney(summary.total_cost.known_amount_bob) }}</dd>
            <dd v-if="summary.total_cost.unknown_count" class="text-xs">{{ summary.total_cost.unknown_count }} proyectos sin costo informado.</dd>
          </div>
          <div v-if="annualBudget">
            <dt class="text-sm font-medium text-heading">Presupuesto registrado en {{ annualBudget.fiscal_year }}</dt>
            <dd class="mt-1 text-xl font-semibold tabular-nums text-heading">{{ observatoryMoney(annualBudget.known_amount_bob) }}</dd>
            <dd class="text-xs">{{ annualBudget.recorded_count }} con registro · {{ annualBudget.missing_record_count }} sin registro<span v-if="annualBudget.unavailable_count"> · {{ annualBudget.unavailable_count }} registros sin monto</span>.</dd>
          </div>
        </dl>
        <p class="mt-2 text-xs leading-relaxed">Fuente: cartera publicada de SIMRED. El total cuenta una vez cada proyecto, aunque beneficie a varios municipios. N/D indica que el dato no está disponible.</p>
      </template>
    </section>

    <ObservatoryInvestmentBreakdown
      :scope="scope"
      :filters="filters"
      :distributions="breakdown"
      :pending="breakdownPending"
      :error="breakdownFailed"
      :fiscal-year="fiscalYear"
      @retry="scopedDistributions ? reloadDistribution() : reloadBase()"
    />

    <section aria-labelledby="investment-list" class="border-t border-border-soft pt-5">
      <h3 id="investment-list" class="mb-3 text-lg font-semibold text-heading">Listado de proyectos</h3>
      <p v-if="listStatus === 'pending'" class="py-4 text-sm" role="status">Consultando los proyectos…</p>
      <div v-else-if="listError" class="py-3 text-sm" role="alert">
        No se pudieron consultar los proyectos. <button type="button" class="min-h-10 font-semibold underline" @click="reloadList()">Reintentar</button>
      </div>
      <p v-else-if="!projectPage?.data.length" class="py-3 text-sm">No hay proyectos publicados que coincidan con la consulta.</p>
      <template v-else>
        <div class="overflow-x-auto" tabindex="0" role="region" aria-label="Tabla de proyectos publicados">
          <table class="w-full min-w-[38rem] text-left text-sm">
            <thead class="bg-surface-soft text-heading">
              <tr>
                <th scope="col" class="p-3">Proyecto</th><th scope="col" class="p-3">Institución</th>
                <th scope="col" class="p-3">Estado</th><th scope="col" class="p-3 text-right">Costo informado</th>
                <th v-if="fiscalYear" scope="col" class="p-3 text-right">Presupuesto {{ fiscalYear }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in projectPage.data" :key="item.id" class="border-b border-border-soft">
                <th scope="row" class="p-3 font-medium">
                  <NuxtLink :to="projectLink(item.id)" class="text-heading underline decoration-brand-copper-dark underline-offset-4">{{ item.short_name || item.name }}</NuxtLink>
                  <span class="mt-1 block text-xs text-body">{{ item.source_code }}<span v-if="item.source_year"> · Fuente {{ item.source_year }}</span></span>
                </th>
                <td class="p-3" :title="item.institution.name">{{ item.institution.code || item.institution.name }}</td>
                <td class="p-3">{{ item.project_status?.name ?? "N/D" }}</td>
                <td class="whitespace-nowrap p-3 text-right tabular-nums">{{ observatoryMoney(item.total_cost_bob) }}</td>
                <td v-if="fiscalYear" class="whitespace-nowrap p-3 text-right tabular-nums">{{ observatoryMoney(item.annual_budget?.amount_bob) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <nav v-if="projectPage.meta.last_page > 1" class="mt-3 flex flex-wrap items-center gap-3 text-sm" aria-label="Páginas de proyectos">
          <button type="button" class="min-h-10 border border-border-soft px-3 disabled:opacity-45" :disabled="page <= 1" @click="page--">Anterior</button>
          <span>Página {{ projectPage.meta.current_page }} de {{ projectPage.meta.last_page }}</span>
          <button type="button" class="min-h-10 border border-border-soft px-3 disabled:opacity-45" :disabled="page >= projectPage.meta.last_page" @click="page++">Siguiente</button>
        </nav>
      </template>
    </section>
  </section>
</template>
