<script setup lang="ts">
import type { InvestmentMetrics } from '~/types/investment'

const props = defineProps<{ costs: InvestmentMetrics['total_cost'] }>()
const headingId = useId()
const percentage = new Intl.NumberFormat('es-BO', { style: 'percent', maximumFractionDigits: 1 })
const selection = ref<string>()
const preview = ref<string>()
const active = computed(() => preview.value ?? selection.value)

const categories = computed(() => [
  { key: 'positive', label: 'Costo mayor que cero', count: props.costs.reported_positive_count, color: '#14786e' },
  { key: 'zero', label: 'Costo registrado en cero', count: props.costs.reported_zero_count, color: '#946823' },
  { key: 'unknown', label: 'Costo no informado', count: props.costs.unknown_count, color: '#a1aeba' },
])
const total = computed(() => categories.value.reduce((sum, category) => sum + category.count, 0))
const tiles = computed(() => {
  if (!total.value) return []
  let cumulative = 0
  return categories.value.flatMap((category) => {
    const start = Math.round(cumulative * 100 / total.value)
    cumulative += category.count
    return Array.from({ length: Math.round(cumulative * 100 / total.value) - start }, () => category)
  })
})
</script>

<template>
  <figure v-if="total" :aria-labelledby="headingId" class="min-w-0 rounded-lg border border-border-soft bg-white p-4 sm:p-5">
    <figcaption :id="headingId" class="text-base font-semibold text-heading">Disponibilidad del costo</figcaption>
    <p class="mt-1 text-xs leading-5 text-body">Cada cuadro representa aproximadamente el 1 % de los proyectos.</p>
    <div class="mt-4 grid items-center gap-4 min-[465px]:grid-cols-[7.25rem_minmax(0,1fr)]">
      <div class="mx-auto grid w-29 grid-cols-10 gap-0.5" aria-hidden="true">
        <span
          v-for="(tile, index) in tiles"
          :key="index"
          class="aspect-square rounded-[2px] transition-opacity"
          :class="{ 'opacity-25': active && active !== tile.key }"
          :style="{ backgroundColor: tile.color }"
        />
      </div>
      <ul class="min-w-0 divide-y divide-border-soft">
        <li v-for="{ key, label, color, count } in categories" :key="key">
          <button
            type="button"
            class="grid min-h-11 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-sm px-1.5 py-1 text-left text-xs hover:bg-surface-soft focus-visible:bg-surface-soft"
            :aria-pressed="selection === key"
            :class="{ 'bg-surface-soft': active === key }"
            @click="selection = selection === key ? undefined : key"
            @focus="preview = key"
            @blur="preview = undefined"
            @pointerenter="preview = key"
            @pointerleave="preview = undefined"
          >
            <span class="size-2.5 rounded-sm" :style="{ backgroundColor: color }" aria-hidden="true" />
            <span class="font-medium text-heading">{{ label }}</span>
            <span class="whitespace-nowrap text-right font-semibold tabular-nums text-heading">{{ count }} <span class="font-normal text-body">({{ percentage.format(count / total) }})</span></span>
          </button>
        </li>
      </ul>
    </div>
  </figure>
</template>
