<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { observatoryBoundaryId, type ObservatoryBoundary } from "~/composables/useObservatoryBoundaries";
import { silhouette } from "~/utils/departmentStats";
import { FADE, placeFocus, placeLabels } from "~/utils/mapLabels";
import type { Box } from "~/utils/regionCamera";
import type { Place } from "~/utils/territoryStats";

/** Los municipios de un territorio, todos con su nombre: dentro si cabe o al lado con una línea. El de la página va grande, al centro y con sus vecinos alrededor. */
const props = defineProps<{
  municipal: ObservatoryBoundary[];
  /** Límites que definen el lienzo; los mismos del mapa para elegir, así los dos encuadres se corresponden. */
  frame: ObservatoryBoundary[];
  places: Place[];
  /** Municipio de la página. */
  current?: number;
  to: (id: number) => RouteLocationRaw;
}>();
const emit = defineEmits<{ placed: [camera: Box, element: HTMLElement] }>();

const stage = useTemplateRef<HTMLElement>("stage");
const size = useElementSize(stage);
const pointed = ref<number>();
/** El de la página sigue en azul aunque se señale a un vecino. */
const lit = (id: number) => id === pointed.value || id === props.current;

const shapes = computed(() => {
  const names = new Map(props.places.map((item) => [item.id, item.name]));
  const own = props.municipal.filter((feature) => names.has(observatoryBoundaryId(feature, "municipality")!));
  const map = own.length ? silhouette(own, 0.25, props.frame) : undefined;
  return (map?.shapes ?? []).map((shape, index) => {
    const id = observatoryBoundaryId(own[index]!, "municipality")!;
    return { ...shape, id, name: names.get(id)! };
  });
});
const centered = computed(() => shapes.value.some((shape) => shape.id === props.current));
const placed = computed(() => {
  if (!size.value || !shapes.value.length) return undefined;
  return centered.value ? placeFocus(shapes.value, props.current!, size.value) : placeLabels(shapes.value, size.value);
});
/** El de la página y el señalado se dibujan al final, con su borde completo. */
const drawn = computed(() => [...shapes.value].sort((a, b) => Number(lit(a.id)) - Number(lit(b.id))));
const outside = computed(() => placed.value?.labels.filter((item) => item.to) ?? []);
const name = (id: number) => props.places.find((item) => item.id === id)?.name;
const anchor = { inside: "-translate-x-1/2 text-center", left: "-translate-x-full pr-1.5 text-right", right: "pl-1.5" };

watch(placed, (value) => { if (value) emit("placed", value.camera, stage.value!); }, { flush: "post" });
</script>

<template>
  <!-- Ocupa solo el alto que usa el dibujo; el lienzo que se mide es fijo. -->
  <div :style="placed && { height: `${placed.height}px` }">
  <div ref="stage" class="canvas pointer-events-none relative *:pointer-events-auto" :style="{ '--fade': `${FADE}px` }">
    <template v-if="placed && size">
      <svg :viewBox="`${placed.camera.x} ${placed.camera.y} ${placed.camera.width} ${placed.camera.height}`" :class="['absolute inset-0 size-full !pointer-events-none *:pointer-events-auto', centered ? 'faded' : '']" stroke-linejoin="round" aria-hidden="true">
        <path
          v-for="shape in drawn"
          :key="shape.id"
          :d="shape.path"
          :class="['cursor-pointer stroke-[#6f7b91] transition-colors duration-150', lit(shape.id) ? 'fill-brand-navy' : 'fill-[#dfe2e7]']"
          stroke-width="1.7"
          vector-effect="non-scaling-stroke"
          :data-municipality="shape.id"
          @pointerenter="$event.pointerType !== 'touch' && (pointed = shape.id)"
          @pointerleave="pointed = undefined"
          @click="navigateTo(to(shape.id))"
        />
      </svg>
      <svg :viewBox="`0 0 ${size.width} ${size.height}`" class="!pointer-events-none absolute inset-0 size-full" aria-hidden="true">
        <g v-for="item in outside" :key="item.id">
          <line :x1="item.x" :y1="item.y" :x2="item.to![0]" :y2="item.to![1]" :class="lit(item.id) ? 'stroke-brand-copper-dark' : 'stroke-brand-navy'" stroke-width="1.2" />
          <circle :cx="item.to![0]" :cy="item.to![1]" r="3" :class="lit(item.id) ? 'fill-white' : 'fill-brand-navy'" />
        </g>
      </svg>
      <ul class="!pointer-events-none *:pointer-events-auto">
        <li v-for="item in placed.labels" :key="item.id">
          <NuxtLink
            :to="to(item.id)"
            :aria-label="name(item.id)"
            :aria-current="item.id === current ? 'page' : undefined"
            :style="{ left: `${item.x}px`, top: `${item.y}px`, fontSize: `${item.size}px` }"
            :class="['absolute -translate-y-1/2 whitespace-nowrap font-semibold leading-[1.2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-copper-dark', anchor[item.side], item.side === 'inside' && lit(item.id) ? 'text-white' : 'text-brand-navy', item.side !== 'inside' && lit(item.id) ? 'underline underline-offset-4' : '', item.quiet ? ['z-10 rounded-sm px-1.5 py-0.5', lit(item.id) ? 'bg-brand-navy' : 'opacity-0 !pointer-events-none'] : '', centered && !lit(item.id) ? '[text-shadow:0_0_3px_#dfe2e7,0_0_3px_#dfe2e7,0_0_4px_#dfe2e7]' : '']"
            @pointerenter="$event.pointerType !== 'touch' && (pointed = item.id)"
            @pointerleave="pointed = undefined"
            @focus="pointed = item.id"
            @blur="pointed = undefined"
          ><span v-for="line in item.lines" :key="line" class="block">{{ line }}</span></NuxtLink>
        </li>
      </ul>
    </template>
    <slot v-else />
  </div>
  </div>
</template>

<style scoped>
/* Los vecinos se desvanecen en los cuatro bordes. */
.faded {
  mask-image: linear-gradient(to right, transparent, #000 var(--fade), #000 calc(100% - var(--fade)), transparent), linear-gradient(transparent, #000 var(--fade), #000 calc(100% - var(--fade)), transparent);
  mask-composite: intersect;
}

.canvas {
  height: 440px;
}

@media (min-width: 40rem) {
  .canvas {
    height: 540px;
  }
}

@media (min-width: 64rem) {
  .canvas {
    height: clamp(260px, 100dvh - 215px, 640px);
  }
}
</style>
