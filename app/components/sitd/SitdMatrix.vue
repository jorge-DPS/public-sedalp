<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { grayColor, lightSoft, listOf, type Advance } from "~/utils/sitdStats";
import { mmBs, type TrafficLight } from "~/utils/simredFormat";

export interface SitdMatrixItem {
  id: number;
  name: string;
  advance: Advance;
  to?: RouteLocationRaw;
}

const props = defineProps<{ items: readonly SitdMatrixItem[] }>();

/** Columnas por inversión, en millones de bolivianos. */
const columns = [
  { label: "Poca inversión", detail: "menos de 25 millones", test: (mm: number) => mm < 25 },
  { label: "Inversión media", detail: "25 a 60 millones", test: (mm: number) => mm >= 25 && mm <= 60 },
  { label: "Mucha inversión", detail: "más de 60 millones", test: (mm: number) => mm > 60 },
];
const rows: { light: TrafficLight; label: string; detail: string }[] = [
  { light: "green", label: "Avanzan", detail: "2 de cada 3 obras o más" },
  { light: "amber", label: "A medias", detail: "entre 40 % y 2 de 3" },
  { light: "red", label: "Atrasadas", detail: "menos de 40 %" },
];

const cell = (light: TrafficLight, column: number) => props.items
  .filter((item) => item.advance.total > 0 && item.advance.light === light && columns[column]?.test(item.advance.cost / 1_000_000))
  .sort((a, b) => b.advance.cost - a.advance.cost);
const empty = computed(() => props.items.filter((item) => !item.advance.total).map((item) => item.name).sort((a, b) => a.localeCompare(b, "es-BO")));
</script>

<template>
  <SitdSection
    title="¿Dónde se invierte más y dónde avanza?"
    lede="Cada municipio está ubicado según cuánto dinero recibe (de izquierda a derecha) y cuántas de sus obras avanzan (de abajo hacia arriba). Cifras en millones de bolivianos."
  >
    <div class="mt-5 overflow-x-auto">
      <table class="w-full min-w-[34rem] table-fixed border-separate border-spacing-[5px] text-[15px]">
        <tbody>
          <tr v-for="row in rows" :key="row.light">
            <th scope="row" class="w-[6.5rem] pr-2 pt-2 text-right align-top font-normal">
              <span class="block text-[15px] text-[#1D2532]">{{ row.label }}</span>
              <span class="block text-[12.5px] leading-snug text-[#5E636B]">{{ row.detail }}</span>
            </th>
            <td v-for="(column, index) in columns" :key="column.label" class="h-[7.5rem] px-4 py-3 align-top" :style="{ background: lightSoft[row.light] }">
              <ul v-if="cell(row.light, index).length" class="space-y-1.5">
                <li v-for="item in cell(row.light, index)" :key="item.id" class="leading-snug">
                  <NuxtLink v-if="item.to" :to="item.to" class="text-[#1D2532] hover:underline">{{ item.name }}</NuxtLink>
                  <span v-else class="text-[#1D2532]">{{ item.name }}</span>
                  <span class="ml-1 tabular-nums text-[#5E636B]">{{ mmBs(item.advance.cost) }}</span>
                </li>
              </ul>
              <span v-else class="text-[#8A8D92]" aria-label="ninguno">—</span>
            </td>
          </tr>
        </tbody>
        <tfoot>
          <tr>
            <td />
            <th v-for="column in columns" :key="column.label" scope="col" class="pt-3 text-center align-top font-normal">
              <span class="block text-[15px] text-[#1D2532]">{{ column.label }}</span>
              <span class="block text-[12.5px] text-[#5E636B]">{{ column.detail }}</span>
            </th>
          </tr>
        </tfoot>
      </table>
    </div>
    <p v-if="empty.length" class="mt-3 flex items-center gap-2.5 text-[15px] text-[#3E444D]">
      <span class="size-2.5 shrink-0 rounded-full" :style="{ background: grayColor }" aria-hidden="true" />
      Sin obras registradas: {{ listOf(empty) }}.
    </p>
  </SitdSection>
</template>
