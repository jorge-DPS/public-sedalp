<script setup lang="ts">
import { share, type MatrixRow } from "~/utils/populationStats";
import { count } from "~/utils/simredFormat";

/** Filas por grupo y columnas por censo. Cada celda: cantidad, porcentaje y tasa media anual. Con `compact`, el título y las notas los pone la página. */
const props = defineProps<{ title: string; rows: MatrixRow[]; source?: string; compact?: boolean }>();
const uncounted = computed(() => props.rows.some((row) => row.cells.some((cell, index) => index > 0 && cell.rate === undefined)));
const years = computed(() => props.rows[0]?.cells.map((cell) => cell.year) ?? []);
const items = (cell: MatrixRow["cells"][number], index: number) => [
  { name: "Cantidad", value: count(cell.count), why: "" },
  { name: "Porcentaje", value: cell.share === undefined ? undefined : share(cell.share), why: "sin dato" },
  { name: "Tasa", value: cell.rate === undefined ? undefined : share(cell.rate), why: index ? "no se calcula" : "sin dato" },
];
</script>

<template>
  <div>
    <div class="overflow-x-auto">
      <table class="w-full table-fixed border-collapse text-left tabular-nums">
        <caption :class="compact ? 'sr-only' : 'pb-4 text-left text-balance text-[18.5px] font-semibold leading-snug'">{{ title }}</caption>
        <colgroup><col class="w-[4.25rem] @[35rem]:w-24"><col v-for="year in years" :key="year"></colgroup>
        <thead>
          <tr class="border-b-2 border-brand-navy"><td /><th v-for="year in years" :key="year" scope="col" class="px-1.5 pb-2 text-base font-semibold @[35rem]:px-3 @[35rem]:text-lg">{{ year }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.label" class="border-b border-border-soft align-top">
            <th scope="row" class="py-4 pr-1 text-[14px] font-semibold @[35rem]:text-base">{{ row.label }}</th>
            <td v-for="(cell, column) in row.cells" :key="cell.year" class="px-1.5 py-4 @[35rem]:px-3">
              <dl class="grid gap-y-2 @[35rem]:gap-y-1.5">
                <div v-for="(item, index) in items(cell, column)" :key="item.name" :class="index ? '@[35rem]:flex @[35rem]:items-baseline @[35rem]:justify-between @[35rem]:gap-x-2' : ''">
                  <dt class="text-xs text-body @[35rem]:text-sm">{{ item.name }}</dt>
                  <dd :class="['whitespace-nowrap', index ? 'text-[14px] @[35rem]:text-[15px]' : 'text-[14px] font-semibold @[35rem]:text-lg']">
                    <template v-if="item.value !== undefined">{{ item.value }}</template><span v-else class="font-normal text-body">— <span class="text-xs @max-[35rem]:block @max-[35rem]:whitespace-normal @[35rem]:text-sm">{{ item.why }}</span></span>
                  </dd>
                </div>
              </dl>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="!compact" class="mt-3 max-w-[80ch] text-sm leading-relaxed text-body"><b class="font-semibold">Cantidad:</b> habitantes. <b class="font-semibold">Tasa:</b> crecimiento medio de cada año desde el censo anterior. <b class="font-semibold">Porcentaje:</b> parte de la población total de ese año.<template v-if="uncounted"> La tasa no se calcula cuando el área no tenía habitantes en uno de los dos censos.</template></p>
    <p v-if="source" class="mt-1.5 text-sm text-body">{{ source }}</p>
  </div>
</template>
