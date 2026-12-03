<script setup lang="ts">
import InvestmentDistribution from '~/components/simred/InvestmentDistribution.vue'
import InvestmentStatusOverview from '~/components/simred/InvestmentStatusOverview.vue'
import type { LaravelResourceResponse } from '~/types/api'
import type { InvestmentDistributions, InvestmentStatusSeries } from '~/types/investment'
import type { TerritoryScope } from '~/types/territory'
import { investmentInstitutionColor } from '~/utils/investment'

const props = defineProps<{
  breakdown: InvestmentDistributions
  filters: TerritoryScope & { institution_id?: number }
}>()
const headingId = useId()
const { public: { apiBase } } = useRuntimeConfig()

const institutions = props.breakdown.institutions.flatMap(({ category, metrics }) => {
  if (category.id === null || !metrics.project_count) return []
  const code = category.code?.toUpperCase() ?? ''
  return [{ id: category.id, code, label: code || category.name }]
})
const gadlp = institutions.find(({ code }) => code === 'GADLP')
const abc = institutions.find(({ code }) => code === 'ABC')
const first = shallowRef((gadlp ?? institutions[0])?.id)
const second = shallowRef(abc && abc.id !== first.value
  ? abc.id
  : institutions.find(({ id }) => id !== first.value)?.id)
const candidates = computed(() => [first.value, second.value].flatMap((id) => {
  const institution = institutions.find((item) => item.id === id)
  return institution ? [institution] : []
}))

const cache = shallowReactive(new Map<number, InvestmentDistributions>())
const needsBreakdown = !props.filters.institution_id && institutions.length > 1
const request = needsBreakdown
  ? useAsyncData('strategic-portfolio:' + JSON.stringify(props.filters), async (_app, { signal }) => {
    return Promise.all(candidates.value.map(async ({ id }) => {
      const cached = cache.get(id)
      if (cached) return { id, breakdown: cached }
      const result = await $fetch<LaravelResourceResponse<InvestmentDistributions>>('/public/investment/distributions', {
        baseURL: apiBase,
        query: { ...props.filters, institution_id: id },
        headers: { Accept: 'application/json' },
        signal,
        timeout: 15000,
        retry: 0,
      })
      return { id, breakdown: result.data }
    }))
  }, { lazy: true, deep: false, watch: [first, second] })
  : undefined

watch(() => request?.data.value, (data) => {
  for (const item of data ?? []) cache.set(item.id, item.breakdown)
}, { immediate: true })

function institutionBreakdown(id: number) {
  return request?.data.value?.find((item) => item.id === id)?.breakdown ?? cache.get(id)
}

const series = computed<InvestmentStatusSeries[]>(() => {
  const single = institutions.length === 1 ? institutions[0] : undefined
  if (single) return [{ label: single.label, color: investmentInstitutionColor(single.code, single.id), rows: props.breakdown.project_statuses }]

  const selected = candidates.value.flatMap(({ id, code, label }) => {
    const data = institutionBreakdown(id)
    const color = investmentInstitutionColor(code, id)
    return data ? [{ label, color, rows: data.project_statuses }] : []
  })
  return selected.length === 2 ? selected : [{ label: 'Total de la consulta', color: '#29476e', rows: props.breakdown.project_statuses }]
})

const destinations = computed(() => {
  const scopedGadlp = gadlp && (institutions.length === 1 ? props.breakdown : institutionBreakdown(gadlp.id))
  const scopedAbc = abc && (institutions.length === 1 ? props.breakdown : institutionBreakdown(abc.id))
  return [
    { id: 'axes', title: scopedGadlp ? 'Ejes estratégicos · GADLP' : 'Ejes estratégicos', rows: (scopedGadlp ?? props.breakdown).strategic_axes, accent: 'copper' as const },
    { id: 'interventions', title: scopedAbc ? 'Tipos de intervención · ABC' : 'Tipos de intervención', rows: (scopedAbc ?? props.breakdown).intervention_types, accent: 'blue' as const },
    { id: 'sectors', title: 'Sectores de inversión', rows: props.breakdown.sectors },
  ].filter(({ rows }) => rows.some(({ category }) => category.id !== null))
})
</script>

<template>
  <div class="min-w-0 space-y-6">
    <InvestmentStatusOverview :rows="breakdown.project_statuses" :series="series">
      <template #comparison>
        <fieldset v-if="needsBreakdown && institutions.length > 2" class="mb-4 flex min-w-0 flex-wrap gap-x-4 gap-y-2">
          <legend class="mb-1 text-sm font-semibold text-heading">Comparar instituciones por estado</legend>
          <label class="flex min-w-0 flex-1 flex-col gap-1 text-xs text-body sm:max-w-56">
            Primera institución
            <select v-model.number="first" class="min-h-11 w-full border border-brand-gray bg-white px-2.5 text-sm text-heading">
              <option v-for="item in institutions" :key="item.id" :value="item.id" :disabled="item.id === second">{{ item.label }}</option>
            </select>
          </label>
          <label class="flex min-w-0 flex-1 flex-col gap-1 text-xs text-body sm:max-w-56">
            Segunda institución
            <select v-model.number="second" class="min-h-11 w-full border border-brand-gray bg-white px-2.5 text-sm text-heading">
              <option v-for="item in institutions" :key="item.id" :value="item.id" :disabled="item.id === first">{{ item.label }}</option>
            </select>
          </label>
        </fieldset>
        <p v-if="request?.pending.value" class="mb-3 text-sm text-body" role="status">Cargando el desglose por institución…</p>
        <div v-else-if="request?.error.value" class="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm" role="alert">
          No se pudo consultar el desglose por institución. Se muestra el total de la consulta.
          <button type="button" class="min-h-11 font-semibold text-heading underline" @click="request.refresh()">Reintentar desglose</button>
        </div>
      </template>
    </InvestmentStatusOverview>

    <section v-if="destinations.length" :aria-labelledby="headingId" class="min-w-0 border-t border-border-soft pt-5">
      <h3 :id="headingId" class="text-lg font-semibold text-heading">Dónde se invierte</h3>
      <p class="mt-1 text-xs text-body">Costo total informado en bolivianos.</p>
      <div class="mt-3 grid min-w-0 gap-5" :class="{ 'lg:grid-cols-2': destinations.length > 1 }">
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
