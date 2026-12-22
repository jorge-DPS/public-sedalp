<script setup lang="ts">
import type { SitdStatus } from "~/composables/useSitdData";
import { statusRows } from "~/utils/sitdStats";
import { count } from "~/utils/simredFormat";

const props = defineProps<{ title: string; statuses: readonly SitdStatus[]; lede?: string }>();
const rows = computed(() => statusRows(props.statuses));
const total = computed(() => rows.value.reduce((sum, row) => sum + row.count, 0));
</script>

<template>
  <SitdSection :title="title" :lede="lede">
    <div v-if="total" class="mt-4 flex h-6 w-full gap-[2px]" role="img" :aria-label="rows.map((row) => row.count + ' ' + row.name.toLocaleLowerCase('es-BO')).join(', ')">
      <span v-for="row in rows" :key="row.code" class="h-full" :style="{ flexGrow: row.count, background: row.color }" :title="row.name + ': ' + row.count" />
    </div>
    <ul class="mt-3 grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-x-6 gap-y-1.5 text-[13px] text-[#3E444D]">
      <li v-for="row in rows" :key="row.code" class="flex items-center gap-2">
        <span class="size-2.5 shrink-0" :style="{ background: row.color }" aria-hidden="true" />
        <span><b class="font-semibold tabular-nums text-heading">{{ count(row.count) }}</b> {{ row.name.toLocaleLowerCase("es-BO") }}</span>
      </li>
    </ul>
  </SitdSection>
</template>
