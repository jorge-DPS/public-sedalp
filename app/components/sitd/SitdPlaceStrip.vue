<script setup lang="ts">
import { observatoryBoundaryId, type ObservatoryBoundary } from "~/composables/useObservatoryBoundaries";
import type { SimredLink } from "~/types/simred";
import { outline } from "~/utils/emblems";
import { count } from "~/utils/simredFormat";
import { LEVELS, territoryShare, type TerritoryFacts, type TerritoryKind } from "~/utils/territoryStats";

/** Franja azul de un territorio, como la de Departamental: su nombre, dónde está y sus datos básicos. */
const props = defineProps<{ level: TerritoryKind; facts: TerritoryFacts; frame?: ObservatoryBoundary[]; link: SimredLink }>();
const title = useTemplateRef<HTMLElement>("title");
defineExpose({ focus: () => title.value?.focus({ preventScroll: true }) });

const map = computed(() => props.frame && outline(props.frame));
const own = computed(() => map.value?.shapes[props.frame!.findIndex((feature) => observatoryBoundaryId(feature, props.level) === props.facts.id)]?.path);
</script>

<template>
  <section class="bg-brand-navy text-simred-sky" aria-labelledby="sitd-lugar">
    <AppContainer :class="['grid items-center gap-x-10 gap-y-7 py-8 lg:min-h-[282px] lg:gap-x-0 lg:py-9', level === 'municipality' ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]' : 'lg:grid-cols-[minmax(0,560fr)_minmax(0,800fr)]']">
      <div class="lg:pr-10">
        <NuxtLink :to="link(level)" class="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-sm px-1 text-[15.5px] font-semibold text-simred-sand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-simred-sand"><span aria-hidden="true">←</span>{{ LEVELS[level].back }}</NuxtLink>
        <h2 id="sitd-lugar" ref="title" tabindex="-1" class="mt-3 text-balance text-[30px] font-semibold leading-[1.15] tracking-[-0.025em] text-white outline-none sm:text-[38px]">{{ LEVELS[level].kind }} {{ facts.name }}</h2>
        <p v-if="level === 'municipality'" class="mt-2.5 text-lg">
          <template v-if="facts.province">Provincia <NuxtLink :to="link('province', facts.province.id)" class="place">{{ facts.province.name }}</NuxtLink></template><template v-if="facts.province && facts.region">, región </template><template v-else-if="facts.region">Región </template><NuxtLink v-if="facts.region" :to="link('region', facts.region.id)" class="place">{{ facts.region.name }}</NuxtLink>
        </p>
        <p v-else-if="facts.share" class="mt-2.5 text-lg">{{ territoryShare(facts.share) }}</p>
      </div>
      <dl :class="['grid items-center gap-x-4', level === 'municipality' ? 'grid-cols-[auto_minmax(0,1fr)]' : 'grid-cols-[auto_minmax(0,1fr)_auto] sm:grid-cols-[auto_auto] sm:justify-start sm:gap-x-10 xl:grid-cols-[minmax(0,460fr)_minmax(0,340fr)] xl:gap-x-0']">
        <div :class="['flex items-center gap-5 sm:gap-[30px]', level === 'municipality' ? '' : 'max-sm:col-span-2']">
          <svg v-if="map" :viewBox="`0 0 ${map.width} ${map.height}`" class="aspect-[454/1000] h-36 shrink-0 overflow-visible sm:h-[206px]" role="img" :aria-label="`Ubicación ${facts.of} en el departamento de La Paz.`" stroke-linejoin="round">
            <path :d="map.shapes.map((shape) => shape.path).join('')" class="fill-[#3a465c] stroke-brand-navy" stroke-width="1" vector-effect="non-scaling-stroke" />
            <!-- Un municipio chico se perdería bajo las divisiones: su borde también es dorado. -->
            <path v-if="own" :d="own" :class="['fill-simred-sand', level === 'municipality' ? 'stroke-simred-sand' : 'stroke-brand-navy']" stroke-width="1" vector-effect="non-scaling-stroke" />
          </svg>
          <span v-else class="block aspect-[454/1000] h-36 shrink-0 sm:h-[206px]" />
          <div v-if="facts.km2 !== undefined" class="flex flex-col-reverse">
            <dt class="mt-1.5 sm:text-lg">de superficie</dt>
            <dd class="whitespace-nowrap text-3xl font-semibold leading-none tabular-nums text-white sm:text-[44px]">{{ count(facts.km2) }} km²</dd>
          </div>
        </div>
        <div v-if="level !== 'municipality'" class="flex flex-col-reverse">
          <dt class="mt-1.5 sm:text-lg">{{ facts.municipalities.length === 1 ? "municipio" : "municipios" }}</dt>
          <dd class="text-3xl font-semibold leading-none tabular-nums text-white sm:text-[44px]">{{ facts.municipalities.length }}</dd>
        </div>
      </dl>
    </AppContainer>
  </section>
</template>

<style scoped>
.place {
  color: #fff;
  font-weight: 500;
  text-decoration: underline;
  text-underline-offset: 4px;
}

.place:focus-visible {
  outline: 2px solid var(--color-simred-sand);
  outline-offset: 2px;
}
</style>
