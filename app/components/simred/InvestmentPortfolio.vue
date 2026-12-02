<script setup lang="ts">
import InvestmentDistribution from '~/components/simred/InvestmentDistribution.vue'
import InvestmentStatusOverview from '~/components/simred/InvestmentStatusOverview.vue'
import type { LaravelResourceResponse } from '~/types/api'
import type { InvestmentDistributions, InvestmentMetricRow, InvestmentStatusSeries } from '~/types/investment'
import type { TerritoryScope } from '~/types/territory'

const props = defineProps<{
  breakdown: InvestmentDistributions
  filters: TerritoryScope & { institution_id?: number }
}>()
const headingId = useId()
const { public: { apiBase } } = useRuntimeConfig()
const colors = { GADLP: '#a48749', ABC: '#426785' } as const
const institutions = props.breakdown.institutions.flatMap(({ category, metrics }) => {
  if (category.id === null || !metrics.project_count) return []
  const code = category.code?.toUpperCase() ?? ''
  return [{ id: category.id, code, label: code || category.name }]
})
const compared = (['GADLP', 'ABC'] as const).flatMap((code) =>
  institutions.filter((item) => item.code === code),
)
const needsBreakdown = !props.filters.institution_id && institutions.length > 1 && compared.length > 0
const request = needsBreakdown
  ? useAsyncData('strategic-portfolio:' + JSON.stringify([props.filters, compared.map(({ id }) => id)]), async (_app, { signal }) =>
    Promise.all(compared.map(async (item) => {
      const result = await $fetch<LaravelResourceResponse<InvestmentDistributions>>('/public/investment/distributions', {
        baseURL: apiBase,
        query: { ...props.filters, institution_id: item.id },
        headers: { Accept: 'application/json' },
        signal,
        timeout: 15000,
        retry: 0,
      })
      return { ...item, breakdown: result.data }
    })), { lazy: true, deep: false })
  : undefined

const byInstitution = computed(() => {
  const single = institutions.length === 1 ? institutions[0] : undefined
  if (single) return [{ ...single, breakdown: props.breakdown }]
  return request?.data.value ?? []
})
const series = computed<InvestmentStatusSeries[]>(() => {
  if (!byInstitution.value.length) {
    return [{ label: 'Total de la consulta', color: '#29476e', rows: props.breakdown.project_statuses }]
  }
  return byInstitution.value.map(({ code, label, breakdown }) => ({
    label,
    color: colors[code as keyof typeof colors] ?? '#29476e',
    rows: breakdown.project_statuses,
  }))
})
const destinations = computed(() => {
  const gadlp = byInstitution.value.find((item) => item.code === 'GADLP')
  const abc = byInstitution.value.find((item) => item.code === 'ABC')
  const isGadlp = institutions.length === 1 && institutions[0]?.code === 'GADLP'
  const isAbc = institutions.length === 1 && institutions[0]?.code === 'ABC'
  const hasGadlp = compared.some((item) => item.code === 'GADLP')
  const hasAbc = compared.some((item) => item.code === 'ABC')
  const axes = gadlp?.breakdown.strategic_axes ?? (!hasGadlp && !isAbc ? props.breakdown.strategic_axes : [])
  const interventions = abc?.breakdown.intervention_types ?? (!hasAbc && !isGadlp ? props.breakdown.intervention_types : [])

  function classified(rows: InvestmentMetricRow[]) {
    return rows.some((item) => item.category.id !== null)
  }

  return [
    { id: 'axes', title: gadlp ? 'Ejes estratégicos · GADLP' : 'Ejes estratégicos', rows: axes, accent: 'copper' as const },
    { id: 'interventions', title: abc ? 'Tipos de intervención · ABC' : 'Tipos de intervención', rows: interventions, accent: 'blue' as const },
  ].filter(({ rows }) => classified(rows))
})
</script>

<template>
  <div class="mt-5 grid min-w-0 gap-3">
    <p v-if="request?.pending.value" class="text-sm text-body" role="status">Cargando el desglose por institución…</p>
    <div v-else-if="request?.error.value" class="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-border-soft bg-white px-3 text-sm" role="alert">
      No se pudo consultar el desglose por institución. Se muestra el total de la consulta.
      <button type="button" class="min-h-11 font-semibold text-heading underline" @click="request.refresh()">Reintentar desglose</button>
    </div>

    <InvestmentStatusOverview :rows="breakdown.project_statuses" :series="series" />

    <section v-if="destinations.length" :aria-labelledby="headingId" class="min-w-0 rounded-lg border border-border-soft bg-white">
      <div class="border-b border-border-soft px-4 py-3.5 sm:px-5">
        <h3 :id="headingId" class="text-base font-semibold text-heading sm:text-lg">Dónde se invierte</h3>
        <p class="mt-1 text-xs text-body">Costo total informado en bolivianos.</p>
      </div>
      <div class="grid gap-3 p-3 sm:p-4" :class="{ 'lg:grid-cols-2': destinations.length > 1 }">
        <InvestmentDistribution
          v-for="item in destinations"
          :key="item.id"
          :title="item.title"
          :rows="item.rows"
          :accent="item.accent"
          rank-by-cost
        />
      </div>
    </section>
  </div>
</template>
