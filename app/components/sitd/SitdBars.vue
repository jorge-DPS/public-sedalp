<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { mmBs } from "~/utils/simredFormat";

export interface SitdBar {
  id: number;
  name: string;
  cost: number;
  to?: RouteLocationRaw;
}
const props = defineProps<{ title: string; lede?: string; rows: readonly SitdBar[] }>();
const max = computed(() => Math.max(1, ...props.rows.map((row) => row.cost)));
</script>

<template>
  <SitdSection :title="title" :lede="lede">
    <ul class="mt-5 space-y-3">
      <li v-for="row in rows" :key="row.id" class="grid grid-cols-[minmax(0,1fr)_7.5rem] items-center gap-x-6 gap-y-1 text-[15px] sm:grid-cols-[13rem_minmax(0,1fr)_7.5rem]">
        <NuxtLink v-if="row.to" :to="row.to" class="truncate text-[#1D2532] hover:underline">{{ row.name }}</NuxtLink>
        <span v-else class="truncate text-[#1D2532]">{{ row.name }}</span>
        <span class="order-3 col-span-2 h-2.5 bg-[#E0E2E4] sm:order-none sm:col-span-1">
          <span v-if="row.cost > 0" class="block h-full bg-[#2F6B49]" :style="{ width: Math.max(1, (row.cost / max) * 100) + '%' }" />
        </span>
        <span class="text-right tabular-nums text-[#3E444D]"><b class="font-semibold text-[#1D2532]">{{ row.cost > 0 ? mmBs(row.cost) : "—" }}</b>{{ row.cost > 0 ? " millones" : "" }}</span>
      </li>
    </ul>
  </SitdSection>
</template>
