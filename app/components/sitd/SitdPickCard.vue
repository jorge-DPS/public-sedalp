<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { territorySummary, type TerritoryFacts, type TerritoryKind } from "~/utils/territoryStats";

/** Datos resumen del territorio señalado y el botón para visitarlo. */
defineProps<{ level: TerritoryKind; territory: TerritoryFacts; to: RouteLocationRaw }>();
const VISIT = { region: "Visitar región", province: "Visitar provincia", municipality: "Visitar municipio" };
</script>

<template>
  <div class="rounded-[5px] bg-brand-navy px-[22px] pb-[22px] pt-5 text-white">
    <p class="text-xl font-semibold leading-tight">{{ territory.name }}</p>
    <dl class="mt-3.5">
      <div v-for="item in territorySummary(territory)" :key="item.label" class="flex items-baseline justify-between gap-4 border-t border-white/25 py-2.5">
        <dt class="text-[15px] text-white/85">{{ item.label }}</dt>
        <dd class="text-right text-[17px] font-semibold leading-tight tabular-nums">{{ item.value }}</dd>
      </div>
    </dl>
    <NuxtLink :to="to" class="mt-2 flex min-h-11 items-center justify-center rounded-[5px] bg-brand-copper px-4 text-[15px] font-semibold text-brand-navy transition-colors hover:bg-simred-sand focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white">{{ VISIT[level] }}<span class="sr-only"> {{ territory.name }}</span></NuxtLink>
  </div>
</template>
