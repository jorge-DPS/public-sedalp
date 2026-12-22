<script setup lang="ts">
import { META, lightColor, type TopicAdvance } from "~/utils/sitdStats";
import { count, percent, ratio } from "~/utils/simredFormat";

defineProps<{ rows: readonly TopicAdvance[]; lede?: string; note?: string }>();
const R = 34;
const C = 2 * Math.PI * R;
// Marca de la meta (2 de cada 3) sobre el anillo, medida desde arriba en sentido horario.
const metaAngle = META * 2 * Math.PI - Math.PI / 2;
const mark = { x1: 50 + (R - 7) * Math.cos(metaAngle), y1: 50 + (R - 7) * Math.sin(metaAngle), x2: 50 + (R + 7) * Math.cos(metaAngle), y2: 50 + (R + 7) * Math.sin(metaAngle) };
</script>

<template>
  <SitdSection title="Avance por temática" :lede="lede ?? 'El anillo es la parte de los proyectos que avanzan; los puntos de arriba son sus sectores, con su semáforo; la marca negra es la meta.'">
    <ul class="mt-6 flex flex-wrap justify-center gap-x-3 gap-y-8">
      <li v-for="row in rows" :key="row.id" class="flex w-[8.75rem] flex-col items-center text-center">
        <span class="flex h-3 items-center gap-1" :aria-label="row.sectors.length + ' sectores'">
          <span v-for="sector in row.sectors" :key="sector.name" class="size-2 rounded-full" :style="{ background: sector.light ? lightColor[sector.light] : '#A9A9A2' }" :title="sector.name + ': ' + sector.total + ' proyectos'" />
        </span>
        <svg viewBox="0 0 100 100" class="mt-2 size-[96px]" role="img" :aria-label="row.label + ': ' + percent(row.advancing, row.total) + ' % avanza'">
          <circle cx="50" cy="50" :r="R" fill="none" stroke="#E6E3D8" stroke-width="9" />
          <circle
            v-if="row.advancing"
            cx="50" cy="50" :r="R" fill="none" :stroke="row.light ? lightColor[row.light] : '#A9A9A2'" stroke-width="9"
            :stroke-dasharray="`${ratio(row.advancing, row.total) * C} ${C}`" transform="rotate(-90 50 50)"
          />
          <line v-bind="mark" stroke="#1D2532" stroke-width="2.5" />
          <text x="50" y="50" text-anchor="middle" dominant-baseline="central" class="fill-heading font-semibold" style="font-size: 18px; font-variant-numeric: tabular-nums">{{ percent(row.advancing, row.total) }} %</text>
        </svg>
        <p class="mt-2 flex items-start justify-center gap-1.5 text-[13.5px] font-semibold leading-tight text-heading">
          {{ row.label }}
        </p>
        <p class="text-[12.5px] text-[#5E636B]">{{ count(row.advancing) }} de {{ count(row.total) }} {{ row.total === 1 ? "proyecto" : "proyectos" }}</p>
      </li>
    </ul>
    <p class="mt-6 flex flex-wrap justify-center gap-x-5 gap-y-1 text-[12.5px] text-[#3E444D]">
      <span class="flex items-center gap-1.5"><span class="size-2 rounded-full" :style="{ background: lightColor.green }" />2 de cada 3 o más</span>
      <span class="flex items-center gap-1.5"><span class="size-2 rounded-full" :style="{ background: lightColor.amber }" />entre 40 % y 2 de 3</span>
      <span class="flex items-center gap-1.5"><span class="size-2 rounded-full" :style="{ background: lightColor.red }" />menos de 40 %</span>
      <span class="flex items-center gap-1.5"><span class="h-[2px] w-3 bg-brand-navy" />meta: 2 de cada 3</span>
    </p>
    <p v-if="note" class="mt-2 text-center text-[12.5px] text-[#5E636B]">{{ note }}</p>
  </SitdSection>
</template>
