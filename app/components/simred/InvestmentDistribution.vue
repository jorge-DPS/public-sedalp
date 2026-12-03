<script setup lang="ts">
import { ChevronDown } from '@lucide/vue'
import type { InvestmentMetricRow } from '~/types/investment'
import { investmentCost, investmentInstitutionColor } from '~/utils/investment'

const props = defineProps<{ title: string; rows: InvestmentMetricRow[]; rankByCost?: boolean; byInstitution?: boolean; accent?: 'copper' | 'blue' }>()
const rows = computed(() => props.rankByCost
  ? [...props.rows].sort((first, second) => Number(second.metrics.total_cost.known_amount_bob ?? -1) - Number(first.metrics.total_cost.known_amount_bob ?? -1))
  : props.rows)
const maximum = computed(() => Math.max(0, ...rows.value.map(({ metrics }) => Number(metrics.total_cost.known_amount_bob ?? 0))))
const tones = { green: 'bg-emerald-700', amber: 'bg-amber-700', red: 'bg-red-700' } as const

function statusClass(trafficLight?: string | null): string {
  return tones[trafficLight as keyof typeof tones] ?? 'bg-brand-navy'
}

function barColor(row: InvestmentMetricRow): string {
  if (props.byInstitution) return investmentInstitutionColor(row.category.code, row.category.id)
  if (props.accent === 'copper') return investmentInstitutionColor('GADLP')
  if (props.accent === 'blue') return investmentInstitutionColor('ABC')
  return '#29476e'
}

function fraction(row: InvestmentMetricRow): number {
  return maximum.value > 0 ? 100 * Number(row.metrics.total_cost.known_amount_bob ?? 0) / maximum.value : 0
}
</script>

<template>
  <section class="min-w-0">
    <h4 class="text-sm font-semibold text-heading">{{ title }}</h4>
    <ul class="mt-2 divide-y divide-border-soft">
      <li v-for="row in rows" :key="row.category.id ?? row.category.name">
        <details class="group">
          <summary class="grid min-h-11 cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 py-2 hover:bg-surface-soft focus-visible:bg-surface-soft [&::-webkit-details-marker]:hidden">
            <span class="min-w-0">
              <span class="flex items-start gap-2 break-words text-xs font-semibold text-heading sm:text-sm">
                <span v-if="row.category.traffic_light" class="mt-1.5 size-2 shrink-0 rounded-full" :class="statusClass(row.category.traffic_light)" aria-hidden="true" />
                {{ row.category.name }}
              </span>
              <span class="mt-0.5 block text-xs text-body">{{ row.metrics.project_count }} {{ row.metrics.project_count === 1 ? 'proyecto' : 'proyectos' }}</span>
            </span>
            <span class="flex items-start justify-end gap-1.5 whitespace-nowrap text-xs font-semibold tabular-nums text-heading sm:text-sm">
              {{ investmentCost(row.metrics.total_cost.known_amount_bob) }}
              <ChevronDown :size="14" class="mt-0.5 shrink-0 text-muted group-open:rotate-180" aria-hidden="true" />
            </span>
            <span v-if="row.metrics.total_cost.known_amount_bob !== null && maximum > 0" class="col-span-2 h-1.5 overflow-hidden bg-brand-cream" aria-hidden="true">
              <span class="block h-full" :style="{ width: fraction(row) + '%', backgroundColor: barColor(row) }" />
            </span>
          </summary>
          <dl class="mb-2 grid gap-1 border-l border-border-soft pl-3 text-xs text-body">
            <div class="flex justify-between gap-2">
              <dt>Costo mayor que cero</dt><dd class="font-semibold tabular-nums text-heading">{{ row.metrics.total_cost.reported_positive_count }}</dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt>Costo registrado en cero</dt><dd class="font-semibold tabular-nums text-heading">{{ row.metrics.total_cost.reported_zero_count }}</dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt>Costo no informado</dt><dd class="font-semibold tabular-nums text-heading">{{ row.metrics.total_cost.unknown_count }}</dd>
            </div>
          </dl>
        </details>
      </li>
    </ul>
  </section>
</template>
