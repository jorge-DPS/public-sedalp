<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { META, lightColor, type Advance } from "~/utils/sitdStats";
import { count, mmBs, percent, ratio } from "~/utils/simredFormat";

export interface SitdAdvanceRow {
  id: number;
  name: string;
  color?: string;
  advance: Advance;
  to?: RouteLocationRaw;
}

defineProps<{ title: string; lede: string; column: string; rows: readonly SitdAdvanceRow[] }>();
</script>

<template>
  <SitdSection :title="title" :lede="lede">
    <div class="mt-4 overflow-x-auto">
      <table class="w-full min-w-[520px] border-collapse text-[13.5px]">
        <thead>
          <tr class="border-b border-brand-navy text-left text-[12px] text-[#5E636B]">
            <th scope="col" class="py-2 pl-7 font-normal">{{ column }}</th>
            <th scope="col" class="w-[44%] py-2 font-normal">Avance contra la meta</th>
            <th scope="col" class="py-2 text-right font-normal">MM Bs</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.id" class="border-b border-border-soft">
            <th scope="row" class="py-2.5 pr-3 text-left font-normal">
              <span class="flex items-center gap-2.5">
                <span class="size-3 shrink-0 rounded-full border-2" :style="{ borderColor: row.color ?? 'transparent' }" aria-hidden="true" />
                <NuxtLink v-if="row.to" :to="row.to" class="text-heading hover:underline">{{ row.name }}</NuxtLink>
                <span v-else class="text-heading">{{ row.name }}</span>
              </span>
            </th>
            <td class="py-2.5 pr-3">
              <span class="flex items-center gap-3">
                <span class="relative h-3 flex-1 bg-[#E6E3D8]">
                  <span class="absolute inset-y-0 left-0" :style="{ width: ratio(row.advance.advancing, row.advance.total) * 100 + '%', background: row.advance.light ? lightColor[row.advance.light] : 'transparent' }" />
                  <span class="absolute -inset-y-1 border-l-2 border-dashed border-brand-navy" :style="{ left: META * 100 + '%' }" aria-hidden="true" />
                </span>
                <span class="w-[5.5rem] shrink-0 whitespace-nowrap text-[12.5px] text-[#5E636B]">
                  <b class="font-semibold" :style="{ color: row.advance.light ? lightColor[row.advance.light] : undefined }">{{ percent(row.advance.advancing, row.advance.total) }} %</b>
                  ({{ count(row.advance.advancing) }} de {{ count(row.advance.total) }})
                </span>
              </span>
            </td>
            <td class="py-2.5 text-right font-semibold tabular-nums text-heading">{{ mmBs(row.advance.cost) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p class="mt-2 text-[12.5px] text-[#5E636B]">La línea punteada es la meta: 2 de cada 3 proyectos en ejecución o concluidos.</p>
  </SitdSection>
</template>
