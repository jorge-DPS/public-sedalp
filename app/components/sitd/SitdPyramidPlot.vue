<script setup lang="ts">
import { scaleLinear } from "d3";
import { share, type PyramidFrame } from "~/utils/populationStats";
import { count } from "~/utils/simredFormat";

/** Dibujo de la pirámide: hombres a la izquierda, edades al centro y mujeres a la derecha, con barras o siluetas escalonadas. */
const props = defineProps<{
  title: string;
  /** Los censos que muestra cada edad al señalarla. */
  frames: PyramidFrame[];
  /** De mayor a menor edad. */
  ages: string[];
  /** Porcentaje que llega al borde. */
  max: number;
  /** Hombres y mujeres de cada edad, uno tras otro. */
  bars?: readonly number[];
  shapes: { year: number; parts: readonly number[]; look: string }[];
}>();
const ROW = 22;
const height = computed(() => props.ages.length * ROW);
const width = computed(() => scaleLinear([0, props.max], [0, 100]));
const ticks = computed(() => Array.from({ length: Math.floor(props.max / 2) + 1 }, (_, index) => index * 2));
const SIDES = [{ name: "Hombres", tone: "bg-simred-slate", offset: 0 }, { name: "Mujeres", tone: "bg-simred-sand", offset: 1 }] as const;
/** Silueta de un sexo, desde el centro hacia el borde. */
const outline = (parts: readonly number[], offset: number) => `M0 0${props.ages.map((_age, index) => `H${width.value(parts[index * 2 + offset] ?? 0).toFixed(2)}V${(index + 1) * ROW}`).join("")}H0`;
</script>

<template>
  <div>
    <div class="grid grid-cols-[minmax(0,1fr)_4.25rem_minmax(0,1fr)] text-[15px] font-semibold sm:grid-cols-[minmax(0,1fr)_5.5rem_minmax(0,1fr)]" aria-hidden="true">
      <template v-for="side in SIDES" :key="side.name">
        <p :class="['flex items-center gap-2', side.offset ? 'col-start-3' : 'justify-end']"><span v-if="bars" :class="['size-3', side.tone]" />{{ side.name }}</p>
        <p v-if="!side.offset" class="text-center font-normal text-body">Edad</p>
      </template>
    </div>
    <div class="relative mt-2 pb-8">
      <div v-for="side in SIDES" :key="side.name" :class="['pointer-events-none absolute top-0 w-[calc(50%-2.125rem)] sm:w-[calc(50%-2.75rem)]', side.offset ? 'right-0' : 'left-0']" :style="{ height: `${height}px` }" aria-hidden="true">
        <span v-for="tick in ticks" :key="tick" class="absolute inset-y-0 border-l border-border-soft" :style="{ [side.offset ? 'left' : 'right']: `${width(tick)}%` }"><span class="absolute left-0 top-full -translate-x-1/2 whitespace-nowrap pt-1.5 text-[13px] tabular-nums text-body">{{ tick }} %</span></span>
        <template v-if="bars"><span v-for="(age, index) in ages" :key="age" :class="['absolute h-[18px]', side.tone, side.offset ? 'left-0' : 'right-0']" :style="{ top: `${index * ROW + 2}px`, width: `${width(bars[index * 2 + side.offset] ?? 0)}%` }" /></template>
        <svg v-if="shapes.length" :viewBox="`0 0 100 ${height}`" preserveAspectRatio="none" :class="['absolute inset-0 z-[1] size-full overflow-visible', side.offset ? '' : '-scale-x-100']">
          <path v-for="shape in shapes" :key="shape.year" :d="outline(shape.parts, side.offset)" :class="shape.look" vector-effect="non-scaling-stroke" />
        </svg>
      </div>
      <table class="relative z-[2] block">
        <caption class="sr-only">{{ title }}</caption>
        <thead class="sr-only"><tr><th scope="col">Hombres</th><th scope="col">Edad</th><th scope="col">Mujeres</th></tr></thead>
        <tbody class="block">
          <tr v-for="(age, index) in ages" :key="age" :tabindex="frames.length ? 0 : undefined" class="group relative grid h-[22px] grid-cols-[minmax(0,1fr)_4.25rem_minmax(0,1fr)] items-center hover:bg-brand-navy/5 focus-visible:outline-2 focus-visible:outline-brand-copper sm:grid-cols-[minmax(0,1fr)_5.5rem_minmax(0,1fr)]">
            <td>
              <span class="sr-only"><template v-for="frame in frames" :key="frame.year">{{ frame.year }}: {{ count(frame.rows[index]!.men) }}, {{ share(frame.rows[index]!.menPart) }}. </template></span>
            </td>
            <th scope="row" class="whitespace-nowrap text-center text-[13px] font-normal leading-none tabular-nums text-body">{{ age }}</th>
            <td>
              <span class="sr-only"><template v-for="frame in frames" :key="frame.year">{{ frame.year }}: {{ count(frame.rows[index]!.women) }}, {{ share(frame.rows[index]!.womenPart) }}. </template></span>
            </td>
            <td v-if="frames.length" :class="['pointer-events-none absolute left-1/2 z-10 grid w-max -translate-x-1/2 grid-cols-[auto_auto_auto] gap-x-3 gap-y-1 rounded-md bg-brand-navy px-3.5 py-2.5 text-[13px] leading-snug tabular-nums text-white opacity-0 group-hover:opacity-100 group-focus:opacity-100', index < 5 ? 'top-full mt-1' : 'bottom-full mb-1']" aria-hidden="true">
              <b class="font-semibold">{{ age.includes(" o más") ? age.replace(" o más", " años o más") : `${age} años` }}</b><span>Hombres</span><span>Mujeres</span>
              <template v-for="frame in frames" :key="frame.year"><b class="font-semibold">{{ frame.year }}</b><span>{{ count(frame.rows[index]!.men) }} ({{ share(frame.rows[index]!.menPart) }})</span><span>{{ count(frame.rows[index]!.women) }} ({{ share(frame.rows[index]!.womenPart) }})</span></template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
