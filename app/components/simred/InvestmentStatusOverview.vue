<script setup lang="ts">
import type { InvestmentMetricRow, InvestmentStatusSeries } from '~/types/investment'
import { investmentCost } from '~/utils/investment'

const props = defineProps<{ rows: InvestmentMetricRow[]; series: InvestmentStatusSeries[] }>()
defineSlots<{ comparison?: () => unknown }>()
const headingId = useId()
const chartId = useId()
const number = new Intl.NumberFormat('es-BO')
const colors = {
  green: { label: 'Verde', fill: '#188052', text: 'text-emerald-800' },
  amber: { label: 'Ámbar', fill: '#ba7917', text: 'text-amber-900' },
  red: { label: 'Rojo', fill: '#c5484d', text: 'text-red-800' },
  unknown: { label: 'Sin semáforo', fill: '#8e98a7', text: 'text-slate-700' },
} as const

function trafficKey(light?: string | null) {
  return light === 'green' || light === 'amber' || light === 'red' ? light : 'unknown'
}

const signals = computed(() => {
  const counts = { green: 0, amber: 0, red: 0, unknown: 0 }
  for (const row of props.rows) counts[trafficKey(row.category.traffic_light)] += row.metrics.project_count
  return (Object.keys(counts) as Array<keyof typeof colors>)
    .filter((key) => key !== 'unknown' || counts.unknown > 0)
    .map((key) => ({ key, count: counts[key], ...colors[key] }))
})
const total = computed(() => signals.value.reduce((sum, signal) => sum + signal.count, 0))
const statuses = computed(() => {
  const columns = props.series.map((series) => new Map(series.rows.map((row) => [row.category.id, row.metrics])))
  return props.rows.map((row) => ({
    category: row.category,
    signal: colors[trafficKey(row.category.traffic_light)],
    metrics: columns.map((column) => column.get(row.category.id)),
  }))
})
const axis = computed(() => {
  const peak = Math.max(1, ...statuses.value.flatMap(({ metrics }) => metrics.map((values) => values?.project_count ?? 0)))
  const intervals = Math.min(peak, 4)
  const step = Math.ceil(peak / intervals)
  return { ceiling: step * intervals, ticks: Array.from({ length: intervals + 1 }, (_value, index) => (intervals - index) * step) }
})
</script>

<template>
  <section v-if="statuses.length" :aria-labelledby="headingId" class="min-w-0 border-t border-border-soft pt-5">
    <div class="mb-4">
      <h3 :id="headingId" class="text-lg font-semibold text-heading">Estados y semáforo</h3>
      <p class="mt-1 text-xs text-body">Semáforo de todos los proyectos incluidos en la consulta.</p>
      <ul class="my-3 flex flex-wrap gap-x-5 gap-y-2">
        <li v-for="signal in signals" :key="signal.key" class="flex items-center gap-2 text-xs font-medium" :class="signal.text">
          <span class="flex min-w-0 items-center gap-1.5">
            <span class="size-2 shrink-0 rounded-full" :style="{ backgroundColor: signal.fill }" aria-hidden="true" />
            {{ signal.label }}
          </span>
          <strong class="font-semibold tabular-nums">{{ number.format(signal.count) }}</strong>
        </li>
      </ul>
      <div v-if="total" class="flex h-1.5 overflow-hidden bg-surface-soft" aria-hidden="true">
        <span
          v-for="signal in signals"
          :key="signal.key"
          class="h-full"
          :style="{ backgroundColor: signal.fill, width: 100 * signal.count / total + '%' }"
        />
      </div>
    </div>

    <slot name="comparison" />

    <figure :aria-labelledby="chartId" class="min-w-0 pb-4">
      <figcaption :id="chartId" class="text-sm font-semibold text-heading">{{ series.length > 1 ? 'Proyectos por estado e institución' : 'Proyectos por estado' }}</figcaption>
      <ul class="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-body" aria-label="Instituciones comparadas">
        <li v-for="item in series" :key="item.label" class="inline-flex items-center gap-1.5">
          <span class="size-2.5 rounded-sm" :style="{ backgroundColor: item.color }" aria-hidden="true" />
          {{ item.label }}
        </li>
      </ul>
      <p v-if="statuses.length > 3" class="mt-2 text-xs text-body lg:hidden">Desliza el gráfico para ver todos los estados.</p>
      <div class="mt-3 overflow-x-auto" tabindex="0" role="region" aria-label="Gráfico de barras de proyectos">
        <div class="grid grid-cols-[2rem_minmax(0,1fr)] pb-1.5 pt-5" :style="{ minWidth: Math.max(260, statuses.length * 106) + 'px' }" aria-hidden="true">
          <ul class="flex h-40 flex-col items-end justify-between pr-2 text-[11px] tabular-nums text-muted">
            <li v-for="tick in axis.ticks" :key="tick" class="leading-none">{{ number.format(tick) }}</li>
          </ul>
          <div class="relative min-w-0 border-l border-border-soft">
            <div class="pointer-events-none absolute inset-x-0 top-0 flex h-40 flex-col justify-between">
              <div v-for="tick in axis.ticks" :key="tick" class="border-t border-border-soft/85" />
            </div>
            <div class="relative grid" :style="{ gridTemplateColumns: 'repeat(' + statuses.length + ', minmax(0, 1fr))' }">
              <div v-for="status in statuses" :key="status.category.id ?? 'unknown'" class="min-w-0">
                <div class="flex h-40 items-end justify-center gap-1.5 px-2.5">
                  <div
                    v-for="(item, index) in series"
                    :key="item.label"
                    class="relative w-full max-w-12"
                    :style="{ backgroundColor: item.color, height: 100 * (status.metrics[index]?.project_count ?? 0) / axis.ceiling + '%' }"
                    :title="item.label + ' · ' + status.category.name + ': ' + number.format(status.metrics[index]?.project_count ?? 0) + ' proyectos'"
                  >
                    <span v-if="status.metrics[index]?.project_count" class="absolute inset-x-0 bottom-full pb-0.5 text-center text-[11px] font-semibold tabular-nums text-heading">
                      {{ number.format(status.metrics[index].project_count) }}
                    </span>
                  </div>
                </div>
                <p class="px-1.5 pt-2.5 text-center text-[11px] font-medium leading-4 text-body">{{ status.category.name }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </figure>

    <div class="overflow-x-auto border-y border-border-soft bg-white" tabindex="0" role="region" aria-label="Detalle de estados por institución">
      <table class="w-full min-w-72 table-fixed text-left text-xs sm:text-sm md:table-auto">
        <caption class="sr-only">Cantidad de proyectos y costo informado en bolivianos por estado e institución. Un guion indica que no hay proyectos.</caption>
        <thead class="bg-surface-soft text-heading">
          <tr>
            <th scope="col" class="w-2/5 border-b border-border-soft px-2.5 py-2.5 font-semibold sm:px-5 md:w-auto">Estado y semáforo</th>
            <th v-for="item in series" :key="item.label" scope="col" class="border-b border-border-soft px-1.5 py-2.5 text-right font-semibold sm:px-4">{{ item.label }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border-soft">
          <tr v-for="status in statuses" :key="status.category.id ?? 'unknown'">
            <th scope="row" class="px-2.5 py-2.5 font-medium sm:px-5">
              <span class="inline-flex max-w-52 items-start gap-1.5 text-xs leading-4" :class="status.signal.text">
                <span class="mt-1 size-2 shrink-0 rounded-full" :style="{ backgroundColor: status.signal.fill }" aria-hidden="true" />
                <span>{{ status.category.name }} <span class="block text-[11px] font-normal">Semáforo {{ status.signal.label }}</span></span>
              </span>
            </th>
            <td v-for="(values, index) in status.metrics" :key="series[index]?.label" class="px-1.5 py-2.5 text-right tabular-nums sm:px-4">
              <span class="block whitespace-nowrap font-semibold text-heading">{{ number.format(values?.project_count ?? 0) }} {{ values?.project_count === 1 ? 'proyecto' : 'proyectos' }}</span>
              <span class="block text-[11px] text-body sm:text-xs">{{ values ? investmentCost(values.total_cost.known_amount_bob).replace(/\s+/u, ' ') : '—' }}</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
