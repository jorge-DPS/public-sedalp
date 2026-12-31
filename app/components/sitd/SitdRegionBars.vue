<script setup lang="ts">
/** Barras por región con una línea de referencia; las que la superan van en cobre. */
const props = defineProps<{ rows: { id: number; name: string; value: number; label: string; detail: string }[]; reference: number; referenceLabel: string; max: number }>();
const left = (value: number) => Math.min(100, Math.max(0, props.max > 0 ? value / props.max * 100 : 0)) + "%";
</script>

<template>
  <div class="grid gap-y-4 [--cols:minmax(0,1fr)_auto] sm:gap-y-3 sm:[--cols:14rem_minmax(0,1fr)_11.5rem]">
    <p class="grid grid-cols-[var(--cols)] gap-x-5 text-[13px] font-medium text-[#7a6330] sm:text-sm">
      <span class="relative h-5 max-sm:col-span-2 sm:col-start-2">
        <span class="absolute whitespace-nowrap" :style="{ left: left(reference) }"><span class="-ml-px border-l-2 border-dashed border-brand-navy pl-1.5">{{ referenceLabel }}</span></span>
      </span>
    </p>
    <ol class="contents">
      <li v-for="row in rows" :key="row.id" class="grid grid-cols-[var(--cols)] items-center gap-x-5 gap-y-1.5">
        <span class="font-medium">{{ row.name }}</span>
        <span class="relative h-6 bg-brand-cream max-sm:order-last max-sm:col-span-2" aria-hidden="true">
          <span :class="['block h-full', row.value > reference ? 'bg-brand-copper' : 'bg-simred-slate']" :style="{ width: left(row.value) }" />
          <span class="absolute -inset-y-1.5 border-l-2 border-dashed border-brand-navy" :style="{ left: left(reference) }" />
        </span>
        <span class="whitespace-nowrap text-sm tabular-nums text-body"><b class="mr-0.5 text-lg font-semibold text-brand-navy">{{ row.label }}</b> {{ row.detail }}</span>
      </li>
    </ol>
  </div>
</template>
