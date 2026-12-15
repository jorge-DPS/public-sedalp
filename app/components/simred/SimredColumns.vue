<script setup lang="ts">
export interface SimredColumn {
  key: string | number;
  label: string;
  value: number;
  display: string;
  color: string;
  title?: string;
}

const props = defineProps<{ columns: readonly SimredColumn[]; height?: number }>();
const max = computed(() => Math.max(1, ...props.columns.map((column) => column.value)));
const chartHeight = computed(() => props.height ?? 160);
</script>

<template>
  <div class="mt-5 overflow-x-auto">
    <div :style="{ minWidth: columns.length * 34 + 'px' }">
      <div class="flex items-end gap-1.5 border-b border-brand-navy px-1" :style="{ height: chartHeight + 24 + 'px' }">
        <div v-for="column in columns" :key="column.key" class="flex h-full flex-1 flex-col items-center justify-end" :title="column.title">
          <span class="mb-1 text-[12px] font-semibold tabular-nums text-heading">{{ column.display }}</span>
          <span
            class="block w-full max-w-[38px] rounded-t-[2px]"
            :style="{ height: Math.max(column.value > 0 ? 2 : 0, (column.value / max) * chartHeight) + 'px', background: column.color }"
          />
        </div>
      </div>
      <div class="flex gap-1.5 px-1 pt-1.5">
        <span v-for="column in columns" :key="column.key" class="flex-1 text-center text-[12px] leading-tight text-[#525862]">{{ column.label }}</span>
      </div>
    </div>
  </div>
</template>
