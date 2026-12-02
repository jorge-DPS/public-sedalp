<script setup lang="ts">
import type { InvestmentTerritoryRow } from '~/types/investment'
import { investmentCost } from '~/utils/investment'

const props = defineProps<{ rows: InvestmentTerritoryRow[] }>()
const headingId = useId()
const selectorId = useId()
const selection = shallowRef<number>()
const preview = shallowRef<number>()
const compactCost = new Intl.NumberFormat('es-BO', { notation: 'compact', maximumFractionDigits: 1 })
const points = computed(() => props.rows.flatMap(({ territory, metrics }) => {
  const cost = metrics.total_cost.known_amount_bob
  if (!territory.name || cost === null || !Number.isFinite(Number(cost))) return []
  return [{ id: territory.id, name: territory.name, cost, count: metrics.project_count }]
}))
const maxProjects = computed(() => Math.max(2, Math.ceil(Math.max(0, ...points.value.map(({ count }) => count)) / 2) * 2))
const maxCost = computed(() => {
  const peak = Math.max(1, ...points.value.map(({ cost }) => Number(cost)))
  const unit = 10 ** Math.floor(Math.log10(peak))
  return Math.ceil(peak / unit) * unit
})
const selected = computed(() => points.value.find(({ id }) => id === selection.value) ?? points.value[0])
const current = computed(() => points.value.find(({ id }) => id === preview.value) ?? selected.value)

function pointLabel(point: (typeof points.value)[number]): string {
  return point.name + ' · ' + point.count + (point.count === 1 ? ' proyecto · ' : ' proyectos · ') + investmentCost(point.cost)
}
</script>

<template>
  <figure v-if="points.length" :aria-labelledby="headingId" class="min-w-0 rounded-lg border border-border-soft bg-white p-4 sm:p-5">
    <figcaption :id="headingId" class="text-base font-semibold text-heading">Proyectos y costo por provincia</figcaption>
    <p class="mt-1 text-xs leading-5">Cada punto representa una provincia con costo informado.</p>

    <div class="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 text-[11px] tabular-nums text-body">
      <span class="col-span-2 mb-2 font-medium text-heading">Costo informado (Bs)</span>
      <div class="flex h-32 flex-col items-end justify-between" aria-hidden="true">
        <span>{{ compactCost.format(maxCost) }}</span>
        <span>{{ compactCost.format(maxCost / 2) }}</span>
        <span>0</span>
      </div>
      <div class="relative mx-3 h-32 border-b border-l border-brand-navy/40 bg-surface-soft" role="group" aria-label="Provincias con costo informado">
        <span class="absolute inset-x-0 top-0 border-t border-border-soft" aria-hidden="true" />
        <span class="absolute inset-x-0 top-1/2 border-t border-dashed border-border-soft" aria-hidden="true" />
        <span class="absolute inset-y-0 left-1/2 border-l border-dashed border-border-soft" aria-hidden="true" />
        <button
          v-for="point in points"
          :key="point.id"
          type="button"
          class="absolute grid size-7 -translate-x-1/2 translate-y-1/2 place-items-center rounded-full focus-visible:z-20"
          :class="{ 'z-10': point.id === current?.id }"
          :style="{ left: 100 * point.count / maxProjects + '%', bottom: 100 * Number(point.cost) / maxCost + '%' }"
          :aria-label="pointLabel(point)"
          :aria-pressed="point.id === selected?.id"
          @click="selection = point.id"
          @focus="preview = point.id"
          @blur="preview = undefined"
          @pointerenter="preview = point.id"
          @pointerleave="preview = undefined"
        >
          <span
            class="rounded-full border-2 border-white"
            :class="point.id === current?.id ? 'size-4 bg-[#946823] ring-2 ring-brand-copper/35' : 'size-3 bg-[#14786e]'"
            aria-hidden="true"
          />
        </button>
      </div>
      <div class="col-start-2 mx-3 mt-2 flex justify-between" aria-hidden="true">
        <span>0</span><span>{{ maxProjects / 2 }}</span><span>{{ maxProjects }}</span>
      </div>
      <span class="col-start-2 mt-1 justify-self-end font-medium text-heading">Proyectos</span>
    </div>

    <label :for="selectorId" class="mt-3 block text-xs font-semibold text-heading">Provincia destacada</label>
    <select :id="selectorId" :value="selected?.id" @change="selection = Number(($event.target as HTMLSelectElement).value)" class="mt-1 min-h-10 w-full rounded-md border border-brand-navy/30 bg-white px-2.5 text-sm text-heading">
      <option v-for="point in points" :key="point.id" :value="point.id">{{ point.name }}</option>
    </select>
    <p v-if="current" class="mt-2 rounded-md bg-surface-soft px-2.5 py-2 text-xs leading-5 font-semibold text-heading" role="status">
      {{ pointLabel(current) }}
    </p>
  </figure>
</template>
