<script setup lang="ts">
import InvestmentCostCoverage from '~/components/simred/InvestmentCostCoverage.vue'
import InvestmentProvinceScatter from '~/components/simred/InvestmentProvinceScatter.vue'
import InvestmentDonut from '~/components/simred/InvestmentDonut.vue'
import InvestmentPortfolio from '~/components/simred/InvestmentPortfolio.vue'
import type { LaravelPaginatedResponse, LaravelResourceResponse } from '~/types/api'
import type { InvestmentDistributions, InvestmentMetrics, InvestmentProject, InvestmentTerritoryRow, Investor } from '~/types/investment'
import type { TerritoryScope } from '~/types/territory'
import { investmentCost, publicQueryInteger } from '~/utils/investment'
import { territoryLink } from '~/utils/maps/territory'

const props = defineProps<{ scope?: TerritoryScope }>()
const route = useRoute()
const router = useRouter()
const headingId = useId()
const page = computed(() => publicQueryInteger(route.query.pagina) ?? 1)
const institution = computed(() => publicQueryInteger(route.query.institucion))
const filters = computed(() => ({ ...props.scope, institution_id: institution.value }))
const projectFilters = computed(() => ({ ...filters.value, page: page.value, per_page: 10 }))
const comparisonFilters = computed(() => ({ ...filters.value, per_page: 50 }))

const { data: investors, error: investorError, refresh: retryInvestors } = usePublicCatalog<Investor>('/public/investment/institutions')
const { data: dashboard, status: dashboardStatus, error: dashboardError, refresh: retryDashboard } = useApi<LaravelResourceResponse<InvestmentMetrics>>('/public/investment/dashboard', { query: filters, lazy: true })
const { data: breakdown, status: breakdownStatus, error: breakdownError, refresh: retryBreakdown } = useApi<LaravelResourceResponse<InvestmentDistributions>>('/public/investment/distributions', { query: filters, lazy: true })
const { data: projects, status: projectStatus, error: projectError, refresh: retryProjects } = useApi<LaravelPaginatedResponse<InvestmentProject>>('/public/investment/projects', { query: projectFilters, lazy: true })
const { data: comparison, status: comparisonStatus, error: comparisonError, refresh: retryComparison } = props.scope ? {} : useApi<LaravelPaginatedResponse<InvestmentTerritoryRow>>('/public/investment/territories/provinces', { query: comparisonFilters, lazy: true })

const metrics = computed(() => dashboard.value?.data)
const hasCostCoverage = computed(() => dashboardStatus.value === 'success' && metrics.value?.has_registered_data)
const hasCostComparison = computed(() => comparisonStatus?.value === 'success' &&
  comparison?.value?.data.some(({ territory, metrics }) => territory.name && metrics.total_cost.known_amount_bob !== null))
const investorsHeadingId = useId()

function changeInstitution(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  void router.push({ path: route.path, hash: route.hash, query: { ...route.query, institucion: value || undefined, pagina: undefined } })
}

function projectPage(number: number) {
  return { path: route.path, query: { ...route.query, pagina: number > 1 ? number : undefined }, hash: '#proyectos-publicados' }
}
</script>

<template>
  <section :aria-labelledby="headingId" class="min-w-0 space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 :id="headingId" class="text-xl font-semibold tracking-tight sm:text-2xl">{{ scope ? 'Inversión territorial' : 'Panorama de inversión' }}</h2>
        <p class="mt-1 max-w-2xl text-sm leading-6 text-body">Consulta el costo informado, el estado y los proyectos de la cartera publicada en SIMRED.</p>
      </div>
      <label class="flex w-full flex-col gap-1.5 text-xs font-semibold text-heading sm:w-auto sm:min-w-64">
        Institución
        <select
          class="min-h-11 w-full rounded-md border border-brand-gray bg-white px-3 text-sm text-heading sm:max-w-80"
          :value="institution ?? ''"
          :disabled="!!investorError"
          @change="changeInstitution"
        >
          <option value="">Todas las instituciones</option>
          <option v-if="institution && !investors?.some((item) => item.id === institution)" :value="institution">Institución seleccionada</option>
          <option v-for="item in investors" :key="item.id" :value="item.id">{{ item.code ? item.code + ' — ' : '' }}{{ item.name }}</option>
        </select>
      </label>
    </div>
    <div v-if="investorError" class="mb-4 flex flex-wrap items-center gap-3 text-sm" role="alert">
      <p>No se pudieron consultar las instituciones.</p>
      <button type="button" class="min-h-11 font-semibold text-heading underline" @click="retryInvestors()">Reintentar instituciones</button>
    </div>
    <nav aria-label="Contenido de inversión" class="flex flex-wrap gap-x-5 border-b border-border-soft text-sm font-semibold text-heading">
      <a href="#proyectos-publicados" class="flex min-h-11 items-center underline decoration-brand-copper/70 underline-offset-4">Proyectos publicados</a>
      <a href="#analisis-inversion" class="flex min-h-11 items-center underline decoration-brand-copper/70 underline-offset-4">Distribución y estados</a>
      <a v-if="!scope" href="#distribucion-territorial" class="flex min-h-11 items-center underline decoration-brand-copper/70 underline-offset-4">Comparación por provincias</a>
    </nav>

    <p v-if="dashboardStatus === 'pending' || dashboardStatus === 'idle'" class="text-sm" role="status">Cargando indicadores…</p>
    <div v-else-if="dashboardError" class="text-sm" role="alert">
      <p>No se pudieron consultar los indicadores.</p>
      <button type="button" class="min-h-11 font-semibold text-heading underline" @click="retryDashboard()">Reintentar indicadores</button>
    </div>
    <p v-else-if="metrics && !metrics.has_registered_data" class="border-l-2 border-border-soft py-1 pl-3 text-sm" role="status">No hay proyectos publicados para esta consulta.</p>
    <div v-else-if="metrics">
      <dl class="grid grid-cols-2 gap-x-5 gap-y-3 border-b border-border-soft pb-4 sm:grid-cols-3">
        <div class="col-span-2 min-w-0 sm:col-span-1">
          <dt class="text-sm text-body">Costo total informado</dt>
          <dd class="mt-1 break-words text-xl font-semibold tabular-nums text-heading">{{ investmentCost(metrics.total_cost.known_amount_bob) }}</dd>
          <dd v-if="metrics.total_cost.unknown_count" class="mt-1 text-xs text-body">{{ metrics.total_cost.unknown_count }} {{ metrics.total_cost.unknown_count === 1 ? 'proyecto sin costo informado' : 'proyectos sin costo informado' }}</dd>
        </div>
        <div>
          <dt class="text-sm text-body">Proyectos</dt>
          <dd class="mt-1 text-xl font-semibold tabular-nums text-heading">{{ metrics.project_count }}</dd>
        </div>
        <div v-if="breakdown && breakdownStatus === 'success'">
          <dt class="text-sm text-body">Instituciones con proyectos</dt>
          <dd class="mt-1 text-xl font-semibold tabular-nums text-heading">{{ breakdown.data.institutions.length }}</dd>
        </div>
      </dl>
      <p class="mt-3 text-xs leading-5 text-body">Cada ficha incluye el costo completo de los proyectos asociados, aunque beneficien a varios territorios. Los subtotales territoriales pueden superponerse.</p>
    </div>

    <div id="analisis-inversion" class="min-w-0 scroll-mt-24 space-y-6" tabindex="-1">
      <p v-if="breakdownStatus === 'pending' || breakdownStatus === 'idle'" class="text-sm" role="status">Cargando distribuciones…</p>
      <div v-else-if="breakdownError" class="text-sm" role="alert">
        <p>No se pudo consultar la distribución.</p>
        <button type="button" class="min-h-11 font-semibold text-heading underline" @click="retryBreakdown()">Reintentar distribuciones</button>
      </div>
      <template v-else-if="breakdown">
        <section v-if="breakdown.data.institutions.length" :aria-labelledby="investorsHeadingId" class="min-w-0 border-t border-border-soft pt-5">
          <h3 :id="investorsHeadingId" class="text-lg font-semibold text-heading">Quién invierte</h3>
          <div class="mt-3 grid min-w-0 gap-6" :class="{ 'lg:grid-cols-2': breakdown.data.institutions.length > 1 }">
            <InvestmentDistribution title="Costo por institución" :rows="breakdown.data.institutions" rank-by-cost by-institution />
            <InvestmentDonut v-if="breakdown.data.institutions.length > 1" title="Proyectos por institución" :rows="breakdown.data.institutions" />
          </div>
        </section>
        <InvestmentPortfolio :key="JSON.stringify(filters)" :breakdown="breakdown.data" :filters="filters" />
      </template>
      <InvestmentCostCoverage v-if="hasCostCoverage && metrics && (metrics.total_cost.unknown_count || metrics.total_cost.reported_zero_count)" :costs="metrics.total_cost" />
    </div>

    <section v-if="!scope" id="distribucion-territorial" class="min-w-0 scroll-mt-24 border-t border-border-soft pt-5" aria-label="Distribución territorial de la inversión" tabindex="-1">
      <h3 class="text-lg font-semibold text-heading">Distribución territorial</h3>
      <p class="mt-1 text-sm text-body">Compara las provincias con proyectos publicados. Las filas pueden superponerse.</p>
      <InvestmentProvinceScatter v-if="hasCostComparison && comparison" :rows="comparison.data" class="mt-4" />
      <div v-if="comparisonError" class="mt-6 text-sm" role="alert">
        <p>No se pudo consultar la comparación provincial.</p>
        <button type="button" class="min-h-11 font-semibold text-heading underline" @click="retryComparison?.()">Reintentar comparación</button>
      </div>
      <p v-else-if="comparisonStatus === 'pending' || comparisonStatus === 'idle'" class="mt-5 text-sm" role="status">Cargando comparación provincial…</p>
      <template v-else-if="comparison?.data.length">
        <div class="mt-5 overflow-x-auto border-y border-border-soft bg-white" tabindex="0" role="region" aria-label="Comparación por provincias">
          <table class="w-full min-w-96 text-left text-sm">
            <caption class="px-4 py-3 text-left text-sm font-semibold text-heading">Comparación por provincias</caption>
            <thead class="border-y border-border-soft bg-brand-cream text-heading">
              <tr><th scope="col" class="px-4 py-2.5">Provincia</th><th scope="col" class="px-4 py-2.5 text-right">Proyectos</th><th scope="col" class="px-4 py-2.5 text-right">Costo informado</th></tr>
            </thead>
            <tbody class="divide-y divide-border-soft">
              <tr v-for="row in comparison.data" :key="row.territory.id">
                <th scope="row" class="px-4 py-2.5 font-medium text-heading"><NuxtLink :to="territoryLink('provinces', row.territory.id)" class="underline underline-offset-4">{{ row.territory.name ?? 'Provincia ' + row.territory.id }}</NuxtLink></th>
                <td class="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{{ row.metrics.project_count }}</td>
                <td class="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{{ investmentCost(row.metrics.total_cost.known_amount_bob) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </section>

    <div id="proyectos-publicados" class="min-w-0 scroll-mt-24 border-t border-border-soft pt-5" tabindex="-1">
      <h3 class="text-lg font-semibold">Proyectos publicados</h3>
      <p v-if="projectStatus === 'pending' || projectStatus === 'idle'" class="mt-3 text-sm" role="status">Cargando proyectos…</p>
      <div v-else-if="projectError" class="mt-3 text-sm" role="alert">
        <p>No se pudieron consultar los proyectos.</p>
        <button type="button" class="min-h-11 font-semibold text-heading underline" @click="retryProjects()">Reintentar proyectos</button>
      </div>
      <p v-else-if="projects && !projects.data.length" class="mt-3 text-sm" role="status">No se encontraron proyectos en esta página.</p>
      <template v-else-if="projects?.data.length">
        <p class="mt-3 text-xs text-body sm:hidden">Desliza la tabla para ver institución, estado y costo.</p>
        <div class="mt-3 overflow-x-auto border-y border-border-soft bg-white" tabindex="0" role="region" aria-label="Listado de proyectos publicados">
        <table class="w-full min-w-[42rem] text-left text-sm">
          <caption class="sr-only">Cartera de proyectos publicados para el territorio y la institución seleccionados</caption>
          <thead class="border-b border-border-soft bg-brand-cream text-heading">
            <tr><th scope="col" class="px-4 py-2.5">Proyecto</th><th scope="col" class="px-4 py-2.5">Institución</th><th scope="col" class="px-4 py-2.5">Estado</th><th scope="col" class="px-4 py-2.5 text-right">Costo informado</th></tr>
          </thead>
          <tbody class="divide-y divide-border-soft">
            <tr v-for="project in projects.data" :key="project.id">
              <th scope="row" class="w-[46%] px-4 py-2.5 font-medium text-heading">
                <NuxtLink :to="'/simred/proyectos/' + project.id" no-prefetch class="underline underline-offset-4">{{ project.name }}</NuxtLink>
                <span v-if="project.source_code" class="mt-1 block text-xs text-body">{{ project.source_code }}</span>
              </th>
              <td class="px-4 py-2.5">{{ project.institution.code || project.institution.name }}</td>
              <td class="px-4 py-2.5">{{ project.project_status?.name ?? 'Sin clasificación' }}</td>
              <td class="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{{ investmentCost(project.total_cost_bob) }}</td>
            </tr>
          </tbody>
        </table>
        </div>
      </template>
      <nav v-if="projects && projects.meta.last_page > 1" aria-label="Paginación de proyectos" class="mt-4 flex flex-wrap items-center gap-4 text-sm">
        <NuxtLink v-if="page > 1" :to="projectPage(page - 1)" class="inline-flex min-h-11 items-center font-semibold text-heading underline">Anterior</NuxtLink>
        <span>Página {{ page }} de {{ projects.meta.last_page }}</span>
        <NuxtLink v-if="page < projects.meta.last_page" :to="projectPage(page + 1)" class="inline-flex min-h-11 items-center font-semibold text-heading underline">Siguiente</NuxtLink>
      </nav>
    </div>
    <p class="mt-5 text-xs leading-5">Fuente de inversión: cartera publicada en SIMRED. N/D indica un costo sin información disponible.</p>
  </section>
</template>
