<script setup lang="ts">
import type { Indicator } from "~/utils/populationStats";

defineProps<{ item: Indicator }>();
</script>

<template>
  <div>
    <p class="text-[15.5px] leading-snug"><b class="mb-1.5 block text-[34px] font-semibold leading-none tabular-nums">{{ item.value }}</b>&#32;{{ item.label }}</p>
    <SitdTrend :points="item.points" class="mt-3 h-[104px]" />
    <p class="mt-2 text-[14.5px] leading-normal text-body">{{ item.note }}</p>
  </div>
</template>
