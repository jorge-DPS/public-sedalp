<script setup lang="ts">
import type { Municipality, TerritoryContext } from "~/types/observatory";
import type {
  InvestmentCategory, InvestmentDistributions, InvestmentEnvelope,
  InvestmentMetrics, InvestmentPage, InvestmentTerritoryLink, PublicInvestmentProject,
} from "~/types/observatoryInvestment";
import { formatObservatoryCount, observatoryMoney } from "~/utils/observatoryMoney";

const props = defineProps<{ scope: TerritoryContext; municipality?: Municipality; territoryLink?: InvestmentTerritoryLink }>();
const selection = reactive({ institution: "", sector: "", status: "", sourceYear: "", fiscalYear: "", search: "" });
const applied = shallowRef<Record<string, string | number | undefined>>({});
const page = shallowRef(1);
const route = useRoute();
const { public: { apiBase } } = useRuntimeConfig();
const scopeKey = props.scope.level + ":" + (props.scope.id ?? "all");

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
} = useLazyAsyncData<InvestmentEnvelope<InvestmentDistributions | null>>("observatory-investment-distribution:" + scopeKey, (_, { signal }) => {
  if (!scopedDistributions.value) return Promise.resolve({ data: null });
  return $fetch<InvestmentEnvelope<InvestmentDistributions>>("/public/investment/distributions", {
    ...environment, query: filters.value, signal,
  });
}, { watch: [filters], dedupe: "cancel" });
const {
  data: summaryResponse, status: summaryStatus, error: summaryError, refresh: reloadSummary,
} = useApi<InvestmentEnvelope<InvestmentMetrics>>("/public/investment/dashboard", {
  key: "observatory-investment-summary:" + scopeKey, query: filters, lazy: true, retry: 0, dedupe: "cancel",
});
const {
  data: departmentResponse, status: departmentStatus, error: departmentError, refresh: reloadDepartment,
} = useLazyAsyncData<InvestmentEnvelope<InvestmentMetrics | null>>("observatory-investment-department:" + scopeKey, (_, { signal }) => {
  if (props.scope.level === "department") return Promise.resolve({ data: null });
  return $fetch<InvestmentEnvelope<InvestmentMetrics>>("/public/investment/dashboard", {
    ...environment, query: applied.value, signal,
  });
}, { watch: [applied], dedupe: "cancel" });
const {
  data: projectPage, status: listStatus, error: listError, refresh: reloadList,
} = useApi<InvestmentPage<PublicInvestmentProject>>("/public/investment/projects", {
  key: "observatory-investment-projects:" + scopeKey, query: listQuery, lazy: true, retry: 0, dedupe: "cancel",
});

const summary = computed(() => summaryResponse.value?.data);
const department = computed(() => {
  if (props.scope.level === "department") return summaryStatus.value === "success" ? summary.value : undefined;
  return departmentStatus.value === "success" ? departmentResponse.value?.data ?? undefined : undefined;
});
const departmentPending = computed(() => (
  props.scope.level === "department" ? summaryStatus.value : departmentStatus.value
) === "pending");
const breakdown = computed(() => scopedDistributions.value
  ? filteredDistributions.value?.data ?? undefined
  : baseDistributions.value?.data);
const breakdownPending = computed(() => scopedDistributions.value
  ? distributionStatus.value === "pending" : baseStatus.value === "pending");
const breakdownFailed = computed(() => scopedDistributions.value
  ? !!distributionError.value : !!baseError.value);
const participatingInstitutions = computed(() => breakdownPending.value || breakdownFailed.value ? undefined
  : breakdown.value?.institutions.filter(({ category }) => category.id !== null).length);
const publishedSectors = computed(() => baseDistributions.value?.data.sectors.filter(({ category }) => category.id !== null) ?? []);
const publishedStatuses = computed(() => baseDistributions.value?.data.project_statuses.filter(({ category }) => category.id !== null) ?? []);
const activeFilters = computed(() => {
  const values = applied.value;
  const institution = institutions.value?.data.find(({ id }) => id === Number(values.institution_id));
  const sector = publishedSectors.value.find(({ category }) => category.id === Number(values.sector_id));
  const status = publishedStatuses.value.find(({ category }) => category.id === Number(values.project_status_id));
  return [
    institution?.code || institution?.name,
    sector?.category.name,
    status?.category.name,
    values.source_year ? "fuente " + values.source_year : undefined,
    values.fiscal_year ? "gestión presupuestaria " + values.fiscal_year : undefined,
    values.search ? "búsqueda «" + values.search + "»" : undefined,
  ].filter(Boolean).join(" · ");
});

const projectId = computed(() => {
  const value = route.query.proyecto;
  const number = typeof value === "string" && /^[1-9]\d*$/.test(value) ? Number(value) : NaN;
  return Number.isSafeInteger(number) ? number : undefined;
});
const detailQuery = computed(() => ({ ...territory.value, fiscal_year: fiscalYear.value }));
const {
  data: projectResponse, status: detailStatus, error: detailError, refresh: reloadDetail,
} = useLazyAsyncData<InvestmentEnvelope<PublicInvestmentProject | null>>("observatory-investment-project-detail:" + scopeKey, (_, { signal }) => {
  if (!projectId.value) return Promise.resolve({ data: null });
  return $fetch<InvestmentEnvelope<PublicInvestmentProject>>(
    "/public/investment/projects/" + projectId.value,
    { ...environment, query: detailQuery.value, signal },
  );
}, { watch: [projectId, detailQuery], dedupe: "cancel" });
const project = computed(() => projectResponse.value?.data?.id === projectId.value ? projectResponse.value?.data : null);
const detailHeading = useTemplateRef<HTMLElement>("detailHeading");
const annualBudget = computed(() => summary.value?.annual_budget);
const conditions = computed(() => {
  const counts = summary.value?.conditions;
  if (!counts) return [];
  return [
    { label: "Nuevos", count: counts.new_count, color: "#397d78" },
    { label: "De continuidad", count: counts.continuing_count, color: "#65849d" },
    { label: "Sin condición informada", count: counts.unknown_count, color: "#6f737a" },
  ];
});

function projectLink(id?: number) {
  const query = { ...route.query };
  if (id === undefined) delete query.proyecto;
  else query.proyecto = String(id);
  return { path: route.path, query };
}

function applyFilters() {
  page.value = 1;
  const search = selection.search.trim();
  const nextFilters = Object.fromEntries(Object.entries({
    institution_id: selection.institution,
    sector_id: selection.sector,
    project_status_id: selection.status,
    source_year: selection.sourceYear,
    fiscal_year: selection.fiscalYear,
    search,
  }).filter(([, value]) => value !== ""));
  if (JSON.stringify(nextFilters) !== JSON.stringify(applied.value)) applied.value = nextFilters;
}
function clearFilters() {
  Object.assign(selection, { institution: "", sector: "", status: "", sourceYear: "", fiscalYear: "", search: "" });
  applyFilters();
}

function retryParticipation() {
  if (summaryError.value) void reloadSummary();
  if (departmentError.value) void reloadDepartment();
}

watch(territory, () => { page.value = 1; });
watch(projectId, (id) => {
  if (id !== undefined) nextTick(() => detailHeading.value?.focus());
}, { flush: "post" });
</script>

<template>
  <section aria-labelledby="investment-title" class="@container min-w-0 space-y-5 pb-5 text-body">
    <header>
      <h2 id="investment-title" class="text-xl font-semibold text-heading">Cartera de proyectos</h2>
      <p class="mt-2 text-sm leading-relaxed">
        Cartera publicada para {{ scope.name }}. El costo informado corresponde al proyecto completo. La gestión presupuestaria consulta el presupuesto registrado para ese año.
      </p>
    </header>

    <section aria-labelledby="investment-totals" class="border border-border-soft bg-white p-4">
      <h3 id="investment-totals" class="text-base font-semibold text-heading">Resultados de la consulta</h3>
      <p v-if="activeFilters" class="mt-1 text-xs leading-relaxed text-body">{{ activeFilters }}</p>
      <p v-if="summaryStatus === 'pending'" class="py-4 text-sm" role="status">Consultando los totales…</p>
      <div v-else-if="summaryError" class="py-3 text-sm" role="alert">
        No se pudieron consultar los totales. <button type="button" class="min-h-10 font-semibold underline" @click="reloadSummary()">Reintentar</button>
      </div>
      <template v-else-if="summary">
        <dl class="mt-3 grid grid-cols-2 gap-x-5 gap-y-4 border-y border-border-soft py-4">
          <div>
            <dt class="text-sm font-medium text-heading">Proyectos publicados</dt>
            <dd class="mt-1 text-xl font-semibold tabular-nums text-heading">{{ formatObservatoryCount(summary.project_count) }}</dd>
          </div>
          <div>
            <dt class="text-sm font-medium text-heading">Instituciones participantes</dt>
            <dd class="mt-1 text-xl font-semibold tabular-nums text-heading">
              {{ participatingInstitutions === undefined ? (breakdownPending ? "…" : "N/D") : formatObservatoryCount(participatingInstitutions) }}
            </dd>
          </div>
          <div class="col-span-2 @min-[30rem]:col-span-1">
            <dt class="text-sm font-medium text-heading">Costo total informado</dt>
            <dd class="mt-1 text-lg font-semibold wrap-anywhere tabular-nums text-heading @min-[30rem]:text-xl">{{ observatoryMoney(summary.total_cost.known_amount_bob) }}</dd>
            <dd v-if="summary.total_cost.unknown_count" class="text-xs">{{ summary.total_cost.unknown_count }} proyectos sin costo informado.</dd>
          </div>
          <div v-if="annualBudget" class="col-span-2 @min-[30rem]:col-span-1">
            <dt class="text-sm font-medium text-heading">Presupuesto registrado en {{ annualBudget.fiscal_year }}</dt>
            <dd class="mt-1 text-lg font-semibold wrap-anywhere tabular-nums text-heading @min-[30rem]:text-xl">{{ observatoryMoney(annualBudget.known_amount_bob) }}</dd>
            <dd class="text-xs">{{ annualBudget.recorded_count }} con registro · {{ annualBudget.missing_record_count }} sin registro<span v-if="annualBudget.unavailable_count"> · {{ annualBudget.unavailable_count }} registros sin monto</span>.</dd>
          </div>
        </dl>
        <div v-if="conditions.length" class="mt-4">
          <p class="text-sm font-medium text-heading">Condición de los proyectos</p>
          <div v-if="summary.project_count" class="mt-2 flex h-2 overflow-hidden bg-surface-soft" aria-hidden="true">
            <span
              v-for="item in conditions"
              :key="item.label"
              :style="{ backgroundColor: item.color, width: item.count / summary.project_count * 100 + '%' }"
            />
          </div>
          <ul class="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs leading-relaxed">
            <li v-for="item in conditions" :key="item.label">
              <span class="me-1 inline-block size-2" :style="{ backgroundColor: item.color }" aria-hidden="true" />
              {{ item.label }} <strong class="font-semibold tabular-nums text-heading">{{ formatObservatoryCount(item.count) }}</strong>
            </li>
          </ul>
        </div>
        <p class="mt-3 text-xs leading-relaxed">Fuente: cartera publicada de SIMRED. El total cuenta una vez cada proyecto, aunque beneficie a varios municipios. N/D indica que el dato no está disponible.</p>
      </template>
    </section>

    <ObservatoryInvestmentParticipation
      v-if="scope.level !== 'department'"
      :scope="scope"
      :municipality="municipality"
      :territory-metrics="summaryStatus === 'success' ? summary : undefined"
      :department-metrics="department"
      :filters="applied"
      :active-filters="activeFilters"
      :fiscal-year="fiscalYear"
      :pending="summaryStatus === 'pending' || departmentPending"
      :failed="!!summaryError || !!departmentError"
      :territory-link="territoryLink"
      @retry="retryParticipation"
    />

    <form aria-label="Filtros de proyectos" class="border-y border-border-soft py-4" @submit.prevent="applyFilters">
      <div class="grid gap-3 @min-[30rem]:grid-cols-2 @min-[45rem]:grid-cols-3">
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
        <dl class="mt-3 grid gap-3 text-sm @min-[30rem]:grid-cols-2 @min-[45rem]:grid-cols-3">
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

    <ObservatoryInvestmentBreakdown
      :scope="scope"
      :filters="filters"
      :distributions="breakdown"
      :pending="breakdownPending"
      :error="breakdownFailed"
      :fiscal-year="fiscalYear"
      :department-metrics="department"
      :department-pending="departmentPending"
      :territory-link="territoryLink"
      @retry="scopedDistributions ? reloadDistribution() : reloadBase()"
    />

    <section aria-labelledby="investment-list" class="min-w-0 border border-border-soft bg-white">
      <h3 id="investment-list" class="border-b border-border-soft px-4 py-3 text-base font-semibold text-heading">Listado de proyectos</h3>
      <p v-if="listStatus === 'pending'" class="p-4 text-sm" role="status">Consultando los proyectos…</p>
      <div v-else-if="listError" class="p-4 text-sm" role="alert">
        No se pudieron consultar los proyectos. <button type="button" class="min-h-10 font-semibold underline" @click="reloadList()">Reintentar</button>
      </div>
      <p v-else-if="!projectPage?.data.length" class="p-4 text-sm">No hay proyectos publicados que coincidan con la consulta.</p>
      <template v-else>
        <div class="max-w-full overflow-x-auto focus-visible:outline-offset-[-3px]" tabindex="0" role="region" aria-label="Tabla de proyectos publicados">
          <table class="w-full min-w-[40rem] text-left text-sm">
            <thead class="bg-surface-soft text-heading">
              <tr>
                <th scope="col" class="min-w-44 px-3 py-2">Proyecto</th>
                <th scope="col" class="px-3 py-2">Institución</th>
                <th scope="col" class="min-w-28 px-3 py-2">Sector</th>
                <th scope="col" class="px-3 py-2">Estado</th>
                <th scope="col" class="px-3 py-2 text-right">Costo informado</th>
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
                <td class="p-3">{{ item.sector?.name ?? "N/D" }}</td>
                <td class="p-3">{{ item.project_status?.name ?? "N/D" }}</td>
                <td class="whitespace-nowrap p-3 text-right tabular-nums">{{ observatoryMoney(item.total_cost_bob) }}</td>
                <td v-if="fiscalYear" class="whitespace-nowrap p-3 text-right tabular-nums">{{ observatoryMoney(item.annual_budget?.amount_bob) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <nav v-if="projectPage.meta.last_page > 1" class="flex flex-wrap items-center gap-3 p-3 text-sm" aria-label="Páginas de proyectos">
          <button type="button" class="min-h-10 border border-border-soft px-3 disabled:opacity-45" :disabled="page <= 1" @click="page--">Anterior</button>
          <span>Página {{ projectPage.meta.current_page }} de {{ projectPage.meta.last_page }}</span>
          <button type="button" class="min-h-10 border border-border-soft px-3 disabled:opacity-45" :disabled="page >= projectPage.meta.last_page" @click="page++">Siguiente</button>
        </nav>
      </template>
    </section>
  </section>
</template>
