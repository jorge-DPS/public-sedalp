<script setup lang="ts">
import { pyramidParts } from "~/composables/usePyramidPlay";
import type { PyramidFrame } from "~/utils/populationStats";

/** Los censos superpuestos en siluetas o uno tras otro con animación. Misma escala en todos. */
const props = defineProps<{ title: string; lead: string; frames: PyramidFrame[] }>();
const mode = ref<"layers" | "motion">("layers");
const MODES = [{ value: "layers" as const, label: "Por capas" }, { value: "motion" as const, label: "Animada" }];

/** Del censo más antiguo al último: relleno, contorno cobre y contorno azul. */
const LOOKS = [
  { look: "fill-simred-sand-light", swatch: "h-3.5 bg-simred-sand-light" },
  { look: "fill-none stroke-brand-copper stroke-[2.5px]", swatch: "h-0 border-t-[3px] border-brand-copper" },
  { look: "fill-none stroke-brand-navy stroke-[3px]", swatch: "h-0 border-t-[3px] border-brand-navy" },
];
const layers = computed(() => props.frames.slice(-LOOKS.length).map((frame, index, list) => ({ frame, ...LOOKS.slice(-list.length)[index]! })));
const hidden = ref<number[]>([]);
const visible = computed(() => layers.value.filter(({ frame }) => !hidden.value.includes(frame.year)));
const flip = (year: number) => { hidden.value = hidden.value.includes(year) ? hidden.value.filter((item) => item !== year) : [...hidden.value, year]; };

const { selected, playing, shown, still, choose, play, halt } = usePyramidPlay(() => props.frames);
const current = computed(() => props.frames[selected.value] ?? props.frames.at(-1)!);
watch(mode, (value) => {
  if (value === "motion" && !still()) play();
  else halt();
});

const ages = computed(() => props.frames.at(-1)!.rows.map((row) => row.label));
const max = computed(() => Math.max(1, ...props.frames.flatMap(pyramidParts)) * 1.03);
const plot = computed(() => mode.value === "layers"
  ? { frames: visible.value.map((item) => item.frame), bars: undefined, shapes: visible.value.map(({ frame, look }) => ({ year: frame.year, parts: pyramidParts(frame), look })) }
  : { frames: selected.value > 0 ? [props.frames[0]!, current.value] : [current.value], bars: shown.value, shapes: selected.value > 0 ? [{ year: props.frames[0]!.year, parts: pyramidParts(props.frames[0]), look: "fill-none stroke-brand-navy stroke-[1.5px] [stroke-dasharray:4_3]" }] : [] });
const button = "min-h-11 rounded-button border px-4 text-[15px] tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-copper";
</script>

<template>
  <SitdBlock :title="title" :lead="lead">
    <template #controls><SitdSegments v-model="mode" label="Forma de ver la pirámide" :options="MODES" /></template>

    <div v-if="mode === 'layers'" class="mt-6 flex flex-wrap gap-x-7 gap-y-1" role="group" aria-label="Censos visibles">
      <label v-for="item in layers" :key="item.frame.year" class="flex min-h-11 cursor-pointer items-center gap-2.5 text-base tabular-nums">
        <input type="checkbox" class="size-5 accent-brand-navy" :checked="!hidden.includes(item.frame.year)" @change="flip(item.frame.year)">
        <span :class="['w-7', item.swatch]" aria-hidden="true" />{{ item.frame.year }}
      </label>
    </div>
    <div v-else class="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Censo de la pirámide">
      <button type="button" :class="[button, 'min-w-32 border-brand-navy bg-brand-navy font-semibold text-white hover:bg-sedalp-green-dark']" @click="playing ? halt() : play()">{{ playing ? "Pausar" : "Reproducir" }}</button>
      <button v-for="(item, index) in frames" :key="item.year" type="button" :aria-pressed="index === selected" :class="[button, index === selected ? 'border-brand-navy font-semibold' : 'border-border-soft text-body hover:border-brand-navy']" @click="choose(index)">{{ item.year }}</button>
      <p class="ml-2 flex items-center gap-2.5 text-[15px] text-body"><span class="w-7 border-t-2 border-dashed border-brand-navy" aria-hidden="true" />{{ frames[0]?.year }}, para comparar</p>
    </div>

    <p class="mt-5 text-lg font-semibold tabular-nums" aria-live="polite">{{ mode === "motion" ? `Censo ${current.year}` : visible.length ? `Censos ${visible.map((item) => item.frame.year).join(", ")}` : "Marque un censo para verlo" }}</p>
    <SitdPyramidPlot class="mt-3" :title="title" :ages="ages" :max="max" v-bind="plot" />
    <slot />
  </SitdBlock>
</template>
