<script setup lang="ts">
import { observatoryBoundaryId, type ObservatoryBoundary } from "~/composables/useObservatoryBoundaries";
import { silhouette } from "~/utils/departmentStats";
import { outline } from "~/utils/emblems";
import { blendCamera, boxAround, cameraFor, during, easeInOut, insideTriangle, type Box } from "~/utils/regionCamera";
import type { TerritoryKind } from "~/utils/territoryStats";

/** El mapa para elegir un territorio. Al elegirlo, el encuadre se acerca hasta el lugar de su propio mapa (SitdPlaceMap). */
const props = defineProps<{
  level: TerritoryKind;
  boundaries: ObservatoryBoundary[];
  /** Territorio que se abre o se cierra, y cuánto se ha avanzado (0 a 1). */
  focusId?: number;
  progress: number;
  /** Municipios de la provincia del señalado: se marca su contorno. */
  mates?: readonly number[];
  /** Encuadre de llegada, ya medido. */
  near?: Box;
}>();
const emit = defineEmits<{ enter: [id: number] }>();
const active = defineModel<number>("active");
defineSlots<{ default(): unknown }>();

/** Trazo ligero para verlos todos; el detallado, de un cuarto de unidad, solo hace falta en el que se acerca. */
const map = computed(() => outline(props.boundaries));
const regions = computed(() => props.boundaries.map((feature, index) => ({ id: observatoryBoundaryId(feature, props.level)!, ...map.value!.shapes[index]! })));
const focus = computed(() => regions.value.find((item) => item.id === props.focusId));
const detailed = computed(() => {
  const own = props.boundaries.filter((feature) => observatoryBoundaryId(feature, props.level) === props.focusId);
  return own.length ? silhouette(own, 0.25, props.boundaries)!.shapes[0]!.path : "";
});

/** El contorno asoma detrás de los suyos, que se dibujan encima. */
const together = computed(() => regions.value.filter((item) => props.mates?.includes(item.id)));

/* El encuadre se calcula en píxeles: hace falta el tamaño real. */
const stage = useTemplateRef<HTMLElement>("stage");
const size = useElementSize(stage);
defineExpose({ stage });

const cameras = computed(() => {
  if (!size.value || !map.value) return undefined;
  const { width, height, wide } = size.value;
  const whole = cameraFor({ x: 0, y: 0, width: map.value.width, height: map.value.height }, size.value, { x: 3, y: 3, width: width - 6, height: height - 6 }, wide ? "left" : "center");
  // Mientras se mide la llegada, un encuadre parecido: apenas se nota al empezar.
  const guess = () => focus.value ? cameraFor(boxAround([focus.value.box]), size.value!, { x: 0, y: wide ? 286 : 0, width: wide ? Math.min(505, width * 0.4) : width, height: wide ? 640 : height }) : whole;
  return { whole, near: props.near ?? guess() };
});
const camera = computed(() => cameras.value && blendCamera(cameras.value.whole, cameras.value.near, easeInOut(props.progress)));
const viewBox = computed(() => camera.value && `${camera.value.x} ${camera.value.y} ${camera.value.width} ${camera.value.height}`);

/* Recuadro de datos: a la derecha del mapa, a la altura de la región, sin tapar a las demás. */
const card = useTemplateRef<HTMLElement>("card");
const CARD = { height: 300, gap: 26 };
const callout = computed(() => {
  const place = regions.value.find((item) => item.id === active.value);
  const whole = cameras.value?.whole;
  if (!place || !whole || !size.value?.wide) return undefined;
  const unit = whole.width / size.value.width;
  const top = Math.min(size.value.height - CARD.height, Math.max(0, (place.y - whole.y) / unit - CARD.height / 2));
  const [from, to] = [whole.y + top * unit, whole.y + (top + CARD.height) * unit];
  const edge = regions.value.flatMap((item) => item.ring).reduce((right, [x, y]) => y >= from && y <= to ? Math.max(right, x) : right, place.x);
  const left = (edge - whole.x) / unit + CARD.gap;
  return { place, end: whole.x + left * unit, style: { left: left + "px", top: top + "px" } };
});
/** Los datos se van con la lista, al empezar el recorrido. */
const facts = computed(() => 1 - during(props.progress, 0, 0.25));

const others = computed(() => 1 - during(props.progress, 0.35, 0.65));

/** Con el dedo, el toque señala y se entra con el botón. */
let pointer = "";
function choose(id: number): void {
  if (pointer === "touch") active.value = id;
  else emit("enter", id);
}
/** Camino del recuadro, el cursor cruza otras regiones: no cuentan mientras siga en esa dirección. Si se detiene en una, sí. */
let last: [number, number] | undefined;
let rest: ReturnType<typeof setTimeout> | undefined;
function hover(event: PointerEvent, id: number): void {
  if (event.pointerType === "touch") return;
  clearTimeout(rest);
  const now: [number, number] = [event.clientX, event.clientY];
  const box = size.value?.wide && last && card.value?.getBoundingClientRect();
  if (id !== active.value && box && insideTriangle(now, [last![0] - 4, last![1]], [box.left, box.top], [box.left, box.bottom])) {
    rest = setTimeout(() => { last = now; active.value = id; }, 250);
    return;
  }
  last = now;
  active.value = id;
}
/** Al llegar al recuadro termina el camino: la región señalada se queda. */
function settle(): void {
  clearTimeout(rest);
  last = undefined;
}
onBeforeUnmount(settle);
</script>

<template>
  <div>
    <!-- Los mismos datos y enlaces están en la lista de al lado; el mapa es una segunda forma de señalarlos. -->
    <div ref="stage" :class="['relative', level === 'municipality' ? 'h-[280px] sm:h-[400px] lg:h-(--pick-height)' : 'h-[340px] sm:h-[460px] lg:h-[680px] xl:h-[780px]']" aria-hidden="true" @pointerdown.capture="pointer = $event.pointerType">
      <svg v-if="viewBox" :viewBox="viewBox" class="block size-full overflow-visible" stroke-linejoin="round">
        <g :class="progress ? 'pointer-events-none' : 'cursor-pointer'">
          <template v-for="item in regions" :key="item.id">
            <path
              :d="progress && item.id === focusId ? detailed : item.path"
              :class="['stroke-white', progress ? '' : 'transition-colors duration-150', (progress ? item.id === focusId : item.id === active) ? 'fill-brand-navy' : 'fill-[#dfe2e7]']"
              :opacity="progress && item.id !== focusId ? others : 1"
              stroke-width="1.6"
              vector-effect="non-scaling-stroke"
              :data-territory="item.id"
              @pointermove="hover($event, item.id)"
              @click="choose(item.id)"
            />
          </template>
        </g>
        <g v-if="together.length && facts" :opacity="facts" class="pointer-events-none">
          <path :d="together.map((item) => item.path).join('')" class="fill-none stroke-brand-copper" stroke-width="4.4" vector-effect="non-scaling-stroke" />
          <path v-for="item in together" :key="item.id" :d="item.path" :class="['stroke-white', item.id === active ? 'fill-brand-navy' : 'fill-[#dfe2e7]']" stroke-width="1.6" vector-effect="non-scaling-stroke" />
        </g>
        <g v-if="callout && facts" :opacity="facts" class="pointer-events-none" stroke-width="1.5">
          <clipPath id="territorio-senalado"><path :d="callout.place.path" /></clipPath>
          <line :x1="callout.place.x" :y1="callout.place.y" :x2="callout.end" :y2="callout.place.y" class="stroke-brand-navy" vector-effect="non-scaling-stroke" />
          <line :x1="callout.place.x" :y1="callout.place.y" :x2="callout.end" :y2="callout.place.y" class="stroke-white" vector-effect="non-scaling-stroke" clip-path="url(#territorio-senalado)" />
          <circle :cx="callout.place.x" :cy="callout.place.y" r="6" class="fill-white" />
        </g>
      </svg>
    </div>
    <div v-if="active !== undefined && facts" ref="card" class="mt-5 lg:absolute lg:mt-0 lg:w-[230px] xl:w-[262px]" :style="[callout?.style, { opacity: facts }]" :inert="facts < 1" @pointerenter="settle"><slot /></div>
  </div>
</template>
