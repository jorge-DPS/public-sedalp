<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { advanceLight, count, percent, ratio } from "~/utils/simredFormat";

export interface SimredLightRow {
  id: number;
  name: string;
  color: string;
  advancing: number;
  stalled: number;
  total: number;
  to: RouteLocationRaw;
}

const props = defineProps<{ rows: readonly SimredLightRow[]; title?: string }>();
const sorted = computed(() => [...props.rows].sort((a, b) => ratio(b.advancing, b.total) - ratio(a.advancing, a.total)));
</script>

<template>
  <SimredSection :title="title ?? 'Semáforo de avance por región'" lede="Verde: 2 de cada 3 proyectos o más avanzan. Ámbar: entre 40 % y 2 de cada 3. Rojo: menos de 40 %.">
    <ul class="mt-4 border-t border-brand-navy">
      <li v-for="row in sorted" :key="row.id">
        <NuxtLink :to="row.to" class="grid border-b border-border-soft grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-3 text-[13.5px] hover:bg-white/60 sm:grid-cols-[minmax(0,15rem)_auto_3.5rem_1fr]">
          <span class="flex items-center gap-3 font-medium text-heading">
            <span class="size-2.5 shrink-0 rounded-full" :style="{ background: row.color }" aria-hidden="true" />{{ row.name }}
          </span>
          <SimredTrafficLight :light="advanceLight(row.advancing, row.total)" />
          <span class="hidden text-right font-semibold tabular-nums sm:block">{{ percent(row.advancing, row.total) }} %</span>
          <span class="col-span-2 pl-[22px] text-[12.5px] text-[#3E444D] sm:col-span-1 sm:pl-0">
            <b class="font-semibold sm:hidden">{{ percent(row.advancing, row.total) }} % · </b>{{ count(row.advancing) }} de {{ count(row.total) }} proyectos avanzan · {{ count(row.stalled) }} paralizados
          </span>
        </NuxtLink>
      </li>
    </ul>
  </SimredSection>
</template>
