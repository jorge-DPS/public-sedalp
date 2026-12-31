<script setup lang="ts">
import { signed, variationRows, type MatrixRow, type Variation } from "~/utils/populationStats";

/** Habitantes que ganó o perdió un territorio entre censos. */
const props = defineProps<{ title: string; rows: MatrixRow[] }>();
const lines = computed(() => variationRows(props.rows));
const tone = (amount: number) => amount > 0 ? "text-simred-up" : "text-simred-down";
const detail = ({ amount, part }: Variation) => !amount ? "" : part === undefined ? "antes no había" : `${signed(part, 2)}\u00a0%`;
</script>

<template>
  <table class="w-full table-fixed border-collapse text-left tabular-nums">
    <caption class="pb-4 text-left text-lg font-semibold leading-snug" aria-live="polite">{{ title }}</caption>
    <colgroup><col class="w-[3.75rem] @[35rem]:w-32"><col v-for="cell in lines[0]?.cells" :key="cell.period"></colgroup>
    <thead>
      <tr class="bg-brand-navy align-bottom text-white">
        <td />
        <th v-for="cell in lines[0]?.cells" :key="cell.period" scope="col" class="px-1.5 py-3 text-[13px] font-semibold leading-snug @[35rem]:px-4 @[35rem]:text-base">{{ cell.whole ? `Total acumulado, ${cell.period}` : cell.period }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in lines" :key="row.label" class="border-b border-border-soft">
        <th scope="row" class="py-4 text-[14px] font-semibold @[35rem]:pl-4 @[35rem]:text-base">{{ row.label }}</th>
        <td v-for="cell in row.cells" :key="cell.period" :class="['px-1.5 py-4 @[35rem]:px-4', cell.whole ? 'bg-brand-cream' : '']">
          <span v-if="!cell.amount" class="text-[14px] text-body @[35rem]:text-base">sin cambio</span>
          <template v-else>
            <b :class="['block whitespace-nowrap text-[13.5px] font-semibold @[35rem]:text-lg', tone(cell.amount)]"><span aria-hidden="true">{{ cell.amount > 0 ? "↑" : "↓" }}&nbsp;</span>{{ signed(cell.amount) }}</b>
            <span class="block text-[13px] text-body @[35rem]:text-[15px]">{{ detail(cell) }}</span>
          </template>
        </td>
      </tr>
    </tbody>
  </table>
</template>
