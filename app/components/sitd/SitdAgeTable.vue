<script setup lang="ts">
import { share, signed, type AgeRow } from "~/utils/populationStats";
import { count } from "~/utils/simredFormat";

/** Los grandes grupos de edad en cada censo y su cambio en puntos porcentuales. */
defineProps<{ rows: AgeRow[] }>();
</script>

<template>
  <table class="w-full table-fixed border-collapse text-left tabular-nums">
    <caption class="sr-only">Población por grandes grupos de edad en cada censo</caption>
    <thead>
      <tr class="border-b-2 border-brand-navy align-bottom leading-tight">
        <th scope="col" class="pb-2 pr-1 text-[13px] font-semibold @[35rem]:text-base @[35rem]:leading-tight">Edad</th>
        <th v-for="cell in rows[0]?.cells" :key="cell.year" scope="col" class="px-1 pb-2 text-[13px] font-semibold @[35rem]:px-3 @[35rem]:text-base @[35rem]:leading-tight">{{ cell.year }}</th>
        <th scope="col" class="px-1 pb-2 text-[13px] font-semibold @[35rem]:px-3 @[35rem]:text-base @[35rem]:leading-tight">Cambio desde {{ rows[0]?.cells[0]?.year }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in rows" :key="row.label" class="border-b border-border-soft align-top">
        <th scope="row" class="py-3.5 pr-1 text-[13px] font-semibold leading-snug @[35rem]:text-base @[35rem]:leading-tight">{{ row.label }}</th>
        <td v-for="cell in row.cells" :key="cell.year" class="px-1 py-3.5 @[35rem]:px-3"><b class="block whitespace-nowrap text-[14px] font-semibold @[35rem]:text-lg">{{ share(cell.part) }}</b><span class="text-xs text-body @[35rem]:text-[15px]">{{ count(cell.people) }}</span></td>
        <td class="px-1 py-3.5 @[35rem]:px-3"><b class="block text-[14px] font-semibold @[35rem]:text-lg">{{ signed(row.change, 1) }}</b><span class="text-xs text-body @[35rem]:text-[15px]">puntos</span></td>
      </tr>
    </tbody>
  </table>
</template>
