<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { colorOf, type Advance } from "~/utils/sitdStats";
import { count, mmBs, percent } from "~/utils/simredFormat";

export interface SitdAdvanceRow {
  id: number;
  name: string;
  advance: Advance;
  to?: RouteLocationRaw;
}

defineProps<{ title: string; lede?: string; column: string; rows: readonly SitdAdvanceRow[] }>();
</script>

<template>
  <SitdSection :title="title" :lede="lede">
    <table class="mt-5 w-full border-collapse border-t-[1.5px] border-[#1D2532] text-[15px]">
      <thead>
        <tr class="border-b border-[#D5D7D9] text-left text-[13px] text-[#5E636B]">
          <th scope="col" class="py-3 font-normal">{{ column }}</th>
          <th scope="col" class="w-[24%] py-3 font-normal">Obras que avanzan</th>
          <th scope="col" class="w-[12%] py-3 text-right font-normal">Obras</th>
          <th scope="col" class="w-[16%] py-3 text-right font-normal">Millones de Bs</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.id" class="border-b border-[#D5D7D9]">
          <th scope="row" class="py-4 pr-3 text-left font-semibold">
            <NuxtLink v-if="row.to" :to="row.to" class="text-[#1D2532] hover:underline">{{ row.name }}</NuxtLink>
            <span v-else class="text-[#1D2532]">{{ row.name }}</span>
          </th>
          <td class="py-4 pr-3">
            <span class="flex items-center gap-2.5 tabular-nums text-[#3E444D]">
              <span class="size-2.5 shrink-0 rounded-full" :style="{ background: colorOf(row.advance.light) }" aria-hidden="true" />
              {{ row.advance.total ? percent(row.advance.advancing, row.advance.total) + " %" : "sin obras" }}
            </span>
          </td>
          <td class="py-4 text-right tabular-nums text-[#3E444D]">{{ count(row.advance.total) }}</td>
          <td class="py-4 text-right font-semibold tabular-nums text-[#1D2532]">{{ mmBs(row.advance.cost) }}</td>
        </tr>
      </tbody>
    </table>
  </SitdSection>
</template>
