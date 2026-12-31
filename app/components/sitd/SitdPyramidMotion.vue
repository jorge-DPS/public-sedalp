<script setup lang="ts">
import { easeCubicInOut, interpolate, scaleLinear, timeout, timer } from "d3";
import type { PyramidFrame } from "~/utils/populationStats";
import { pyramidChange, share } from "~/utils/populationStats";
import { count } from "~/utils/simredFormat";

/** Pirámide de edades: los censos superpuestos o uno por uno, con animación. Misma escala en todos; la línea punteada es el primer censo. */
const props = defineProps<{ frames: PyramidFrame[] }>();

const MOVE = 1200;
const PAUSE = 900;

/** Mujeres y hombres de cada grupo, uno tras otro. */
const parts = (frame?: PyramidFrame): number[] => frame?.rows.flatMap((row) => [row.womenPart, row.menPart]) ?? [];

const selected = ref(props.frames.length - 1);
const playing = ref(false);
/** Todos los censos a la vez: el último en barras y los anteriores en contorno. */
const layered = ref(true);
const shown = shallowRef(parts(props.frames.at(-1)));

const frame = computed(() => props.frames[selected.value] ?? props.frames.at(-1)!);
const first = computed(() => props.frames[0]!);
const outline = computed(() => selected.value > 0 && !layered.value ? parts(first.value) : []);
const years = computed(() => new Intl.ListFormat("es", { type: "conjunction" }).format(props.frames.map((item) => String(item.year))));
const series = computed(() => {
  const when = layered.value ? `, ${frame.value.year}` : "";
  return [
    { label: `Mujeres${when}`, tone: layered.value ? "bg-brand-copper/60" : "bg-brand-copper" }, { label: `Hombres${when}`, tone: layered.value ? "bg-simred-steel/60" : "bg-simred-steel" },
    ...(layered.value
      ? props.frames.slice(0, -1).map((item, index) => ({ label: `Censo ${item.year}`, tone: `h-0! w-7! border-t-2 border-brand-navy ${index ? "" : "border-dashed"}` }))
      : [{ label: `Censo ${first.value.year}, para comparar`, tone: "border border-dashed border-brand-navy" }]),
  ];
});

const width = computed(() => scaleLinear([0, Math.max(1, ...props.frames.flatMap(parts)) * 1.02], [0, 100]));
/* Marcas pares a cada lado del cero. */
const ticks = computed(() => {
  const side = Array.from({ length: Math.floor(width.value.domain()[1]! / 2) }, (_, index) => (index + 1) * 2);
  return [...side.map((value) => -value).reverse(), 0, ...side].map((value) => ({ value, left: 50 + width.value(value) / 2 }));
});
const size = (values: readonly number[], index: number) => ({ width: `${width.value(values[index] ?? 0)}%` });

/** Contorno escalonado de un censo: mujeres hacia la izquierda y hombres hacia la derecha, en un lienzo de -100 a 100. */
const ROW = 18;
const side = (values: readonly number[], direction: 1 | -1): string => `M0 0${values.map((value, index) => `H${(width.value(value) * direction).toFixed(2)}V${(index + 1) * ROW}`).join("")}H0`;
const layers = computed(() => layered.value ? props.frames.slice(0, -1).map(({ year, rows }) => ({ year, path: side(rows.map((row) => row.womenPart), -1) + side(rows.map((row) => row.menPart), 1) })) : []);
/** Los censos que muestra cada fila: todos o solo el elegido. */
const visible = computed(() => layered.value ? props.frames : [frame.value]);

let running: { stop: () => void } | undefined;
function halt(): void {
  running?.stop();
  running = undefined;
  playing.value = false;
}

function move(index: number, done?: () => void): void {
  running?.stop();
  selected.value = index;
  const target = parts(props.frames[index]);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    shown.value = target;
    done?.();
    return;
  }
  const between = interpolate(shown.value, target);
  const clock = timer((elapsed) => {
    const progress = Math.min(1, elapsed / MOVE);
    // `interpolate` reutiliza su lista: sin la copia, Vue no nota el cambio.
    shown.value = [...between(easeCubicInOut(progress))];
    if (progress < 1) return;
    clock.stop();
    done?.();
  });
  running = clock;
}

function choose(index: number): void {
  halt();
  layered.value = false;
  move(index);
}

function compare(): void {
  halt();
  layered.value = true;
  move(props.frames.length - 1);
}

function toggle(): void {
  if (playing.value) return halt();
  playing.value = true;
  layered.value = false;
  const step = (index: number): void => move(index, () => {
    if (index >= props.frames.length - 1) {
      // Al terminar quedan los tres censos juntos, para ver la diferencia.
      running = timeout(compare, PAUSE);
      return;
    }
    running = timeout(() => step(index + 1), PAUSE);
  });
  step(selected.value >= props.frames.length - 1 ? 0 : selected.value + 1);
}

watch(() => props.frames, (frames) => {
  halt();
  selected.value = frames.length - 1;
  shown.value = parts(frames.at(-1));
});
onBeforeUnmount(halt);
</script>

<template>
  <div>
    <h4 class="text-balance text-[18.5px] font-semibold leading-snug" aria-live="polite">Pirámide de edades, {{ layered ? years : frame.year }} (% de la población)</h4>
    <div class="mt-3 flex flex-wrap items-center gap-1.5 sm:gap-2" role="group" aria-label="Censo de la pirámide">
      <button type="button" :aria-pressed="layered" :class="['min-h-11 rounded-button border px-3 text-[15px] sm:px-4', layered ? 'border-brand-navy font-semibold text-brand-navy' : 'border-border-soft text-body hover:border-brand-navy']" @click="compare">Comparar</button>
      <button type="button" class="min-h-11 min-w-28 rounded-button bg-brand-navy px-3 sm:min-w-32 sm:px-4 text-[15px] font-semibold text-white hover:bg-sedalp-green-dark" @click="toggle">{{ playing ? "Pausar" : "Reproducir" }}</button>
      <span class="basis-full sm:hidden" />
      <button
        v-for="(item, index) in frames" :key="item.year" type="button" :aria-pressed="!layered && index === selected"
        :class="['min-h-11 rounded-button border px-3 sm:px-4 text-[15px] tabular-nums', !layered && index === selected ? 'border-brand-navy font-semibold text-brand-navy' : 'border-border-soft text-body hover:border-brand-navy']"
        @click="choose(index)"
      >{{ item.year }}</button>
    </div>
    <SitdLegend :series="series" />
    <div class="relative mt-4 pb-8">
      <div class="absolute inset-y-0 left-[4.75rem] right-0 text-[13px] tabular-nums text-body" aria-hidden="true">
        <span v-for="tick in ticks" :key="tick.value" class="absolute bottom-7 top-0 border-l border-border-soft" :style="{ left: tick.left + '%' }"><span class="absolute left-0 top-full -translate-x-1/2 whitespace-nowrap pt-1.5">{{ Math.abs(tick.value) }} %</span></span>
      </div>
      <table class="relative block">
        <caption class="sr-only">Pirámide de edades, {{ layered ? years : frame.year }}</caption>
        <thead class="sr-only"><tr><th scope="col">Edad</th><th scope="col">Mujeres</th><th scope="col">Hombres</th></tr></thead>
        <tbody class="block">
          <tr v-for="(row, index) in frame.rows" :key="row.label" tabindex="0" class="group relative grid h-[18px] grid-cols-[4.75rem_minmax(0,1fr)_minmax(0,1fr)] items-center focus-visible:outline-2 focus-visible:outline-brand-copper">
            <th scope="row" class="whitespace-nowrap text-left text-[13px] font-normal leading-none tabular-nums text-body">{{ row.label }}</th>
            <td class="relative flex h-[15px] justify-end">
              <span :class="layered ? 'bg-brand-copper/60' : 'bg-brand-copper group-hover:opacity-85'" :style="size(shown, index * 2)" />
              <span v-if="outline.length" class="absolute inset-y-0 right-0 border border-r-0 border-dashed border-brand-navy" :style="size(outline, index * 2)" aria-hidden="true" />
              <span class="sr-only"><template v-for="item in visible" :key="item.year">{{ item.year }}: {{ count(item.rows[index]!.women) }}, {{ share(item.rows[index]!.womenPart) }}. </template></span>
            </td>
            <td class="relative flex h-[15px]">
              <span :class="layered ? 'bg-simred-steel/60' : 'bg-simred-steel group-hover:opacity-85'" :style="size(shown, index * 2 + 1)" />
              <span v-if="outline.length" class="absolute inset-y-0 left-0 border border-l-0 border-dashed border-brand-navy" :style="size(outline, index * 2 + 1)" aria-hidden="true" />
              <span class="sr-only"><template v-for="item in visible" :key="item.year">{{ item.year }}: {{ count(item.rows[index]!.men) }}, {{ share(item.rows[index]!.menPart) }}. </template></span>
            </td>
            <td class="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 grid w-max -translate-x-1/2 gap-1 rounded-md bg-brand-navy px-3.5 py-2.5 text-[13px] leading-snug tabular-nums text-white opacity-0 group-hover:opacity-100 group-focus:opacity-100" aria-hidden="true">
              <b class="font-semibold">{{ row.label }} años{{ layered ? "" : `, ${frame.year}` }}</b>
              <span v-if="layered" class="grid grid-cols-[auto_auto_auto] gap-x-3 gap-y-1">
                <span /><span>Mujeres</span><span>Hombres</span>
                <template v-for="item in visible" :key="item.year"><b class="font-semibold">{{ item.year }}</b><span>{{ count(item.rows[index]!.women) }} ({{ share(item.rows[index]!.womenPart) }})</span><span>{{ count(item.rows[index]!.men) }} ({{ share(item.rows[index]!.menPart) }})</span></template>
              </span>
              <template v-else>
                <span>Mujeres: {{ count(row.women) }} ({{ share(row.womenPart) }})</span>
                <span>Hombres: {{ count(row.men) }} ({{ share(row.menPart) }})</span>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
      <svg v-if="layers.length" class="pointer-events-none absolute left-[4.75rem] top-0 w-[calc(100%-4.75rem)]" :style="{ height: `${frame.rows.length * ROW}px` }" :viewBox="`-100 0 200 ${frame.rows.length * ROW}`" preserveAspectRatio="none" fill="none" stroke="currentColor" aria-hidden="true">
        <path v-for="(layer, index) in layers" :key="layer.year" :d="layer.path" :stroke-width="index ? 1.5 : 2" :stroke-dasharray="index ? undefined : '4 3'" vector-effect="non-scaling-stroke" />
      </svg>
    </div>
    <p class="mt-4 max-w-[70ch] text-[15.5px] leading-relaxed text-body">{{ layered ? pyramidChange(frames) : frame.note }}</p>
  </div>
</template>
