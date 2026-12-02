<script setup lang="ts">
import type { InvestmentMetricRow } from '~/types/investment'

const props = defineProps<{ title: string; rows: InvestmentMetricRow[] }>()
const headingId = useId()
const colors = ['#29476e', '#946823', '#14786e', '#9d5551', '#715c94', '#557c99', '#667743']
const formatPercent = new Intl.NumberFormat('es-BO', { style: 'percent', maximumFractionDigits: 1 })
const selection = ref<string>()
const preview = ref<string>()
const active = computed(() => preview.value ?? selection.value)

const distribution = computed(() => {
  const categories = props.rows
    .filter(({ metrics }) => metrics.project_count > 0)
    .map(({ category, metrics }) => ({ key: String(category.id ?? category.name), label: category.name, count: metrics.project_count }))
    .sort((first, second) => second.count - first.count)
  const visible = categories.slice(0, colors.length)
  const others = categories.slice(colors.length)
  const total = categories.reduce((sum, { count }) => sum + count, 0)

  if (others.length) {
    visible.push({ key: '__other', label: 'Otras categorías', count: others.reduce((sum, { count }) => sum + count, 0) })
  }

  let cumulative = 0
  const slices = visible.map((category, index) => {
    const start = cumulative / total
    cumulative += category.count
    return { ...category, color: colors[index] ?? '#727783', start, end: cumulative / total }
  })

  return { total, slices }
})

const gradient = computed(() => {
  const highlighted = distribution.value.slices.some(({ key }) => active.value === key)
  const stops = distribution.value.slices.map(({ key, color, start, end }) =>
    (highlighted && active.value !== key ? color + '40' : color) + ' ' + start + 'turn ' + end + 'turn',
  )
  return 'conic-gradient(' + stops.join(', ') + ')'
})
</script>

<template>
  <figure v-if="distribution.total" class="min-w-0 rounded-lg border border-border-soft bg-white p-4 sm:p-5" :aria-labelledby="headingId">
    <figcaption :id="headingId" class="text-base font-semibold text-heading">{{ title }}</figcaption>
    <p class="sr-only">{{ distribution.total }} proyectos en esta distribución.</p>
    <div class="mt-4 grid min-w-0 items-center gap-4 min-[465px]:grid-cols-[auto_minmax(0,1fr)]">
      <div
        aria-hidden="true"
        class="mx-auto grid size-29 place-items-center rounded-full"
        :style="{ backgroundImage: gradient }"
      >
        <div class="grid size-20 content-center rounded-full bg-white text-center">
          <span class="text-xl font-semibold tabular-nums text-heading">{{ distribution.total }}</span>
          <span class="text-xs text-body">{{ distribution.total === 1 ? 'proyecto' : 'proyectos' }}</span>
        </div>
      </div>
      <ul class="min-w-0 divide-y divide-border-soft">
        <li v-for="slice in distribution.slices" :key="slice.key">
          <button
            type="button"
            class="grid min-h-11 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-sm px-1.5 py-1 text-left text-xs hover:bg-surface-soft focus-visible:bg-surface-soft"
            :aria-pressed="selection === slice.key"
            :class="{ 'bg-surface-soft': active === slice.key }"
            @click="selection = selection === slice.key ? undefined : slice.key"
            @focus="preview = slice.key"
            @blur="preview = undefined"
            @pointerenter="preview = slice.key"
            @pointerleave="preview = undefined"
          >
            <span class="size-2.5 rounded-full" :style="{ backgroundColor: slice.color }" aria-hidden="true" />
            <span class="break-words font-medium text-heading">{{ slice.label }}</span>
            <span class="text-right font-semibold whitespace-nowrap tabular-nums text-heading">
              {{ slice.count }} <span class="font-normal text-body">({{ formatPercent.format(slice.count / distribution.total) }})</span>
            </span>
          </button>
        </li>
      </ul>
    </div>
  </figure>
</template>
