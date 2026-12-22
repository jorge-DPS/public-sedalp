<script setup lang="ts">
export interface SitdFigure {
  key: string;
  label: string;
  value: string;
  detail: string;
  color?: string;
}
defineProps<{ items: readonly SitdFigure[]; columns?: 2 | 4 }>();
</script>

<template>
  <dl :class="['mt-5 grid gap-y-6', columns === 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4']">
    <div v-for="(item, index) in items" :key="item.key" :class="['min-w-0 pr-4', index % (columns ?? 4) > 0 ? 'border-l border-border-soft pl-4' : '', columns !== 2 && index === 2 ? 'max-sm:border-l-0 max-sm:pl-0' : '']">
      <dt class="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#6E5A2C]">{{ item.label }}
      </dt>
      <dd class="mt-2 text-[34px] font-semibold leading-none tabular-nums tracking-[-0.01em]" :style="{ color: item.color ?? '#1D2532' }">{{ item.value }}</dd>
      <dd class="mt-2 text-[13px] leading-snug text-[#525862]">{{ item.detail }}</dd>
    </div>
  </dl>
</template>
