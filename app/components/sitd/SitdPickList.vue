<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import { NuxtLink } from "#components";
import { groupBy, type Emblem } from "~/utils/emblems";
import { plain } from "~/utils/populationStats";
import { territorySummary, type TerritoryFacts, type TerritoryKind } from "~/utils/territoryStats";

/** Los territorios de un nivel: las regiones con su animal, las provincias con su silueta y los municipios agrupados por provincia. Señalar uno lo marca en el mapa y muestra sus datos; el clic lo abre. */
const props = defineProps<{ level: TerritoryKind; territories: TerritoryFacts[]; /** Por provincia. */ emblems: ReadonlyMap<number, Emblem>; search: string; to: (id: number) => RouteLocationRaw; toProvince: (id: number) => RouteLocationRaw }>();
defineEmits<{ clear: [] }>();
const active = defineModel<number>("active");

const shown = computed(() => props.territories.filter((item) => plain(item.name).includes(plain(props.search))));
/** Provincias en orden alfabético con los municipios que coinciden con la búsqueda. */
const groups = computed(() => [...groupBy(props.level === "municipality" ? shown.value : [], (item) => item.province?.id)]
  .map(([id, items]) => ({ id, name: items[0]!.province?.name ?? "Sin provincia", items }))
  .sort((a, b) => a.name.localeCompare(b.name, "es-BO")));

/** Con el dedo, el primer toque solo señala. */
let pointer = "";
function tap(event: MouseEvent, id: number): void {
  if (pointer === "touch" && active.value !== id) {
    event.preventDefault();
    active.value = id;
  }
}
/** El foco que trae un toque no cuenta: si no, el primer toque ya abriría. */
function focus(event: FocusEvent, id: number): void {
  if ((event.target as HTMLElement).matches(":focus-visible")) active.value = id;
}
const point = (id: number) => ({
  pointerdown: (event: PointerEvent) => { pointer = event.pointerType; },
  pointerenter: (event: PointerEvent) => { if (event.pointerType !== "touch") active.value = id; },
  focus: (event: FocusEvent) => focus(event, id),
});
const summary = (item: TerritoryFacts) => territorySummary(item).map((fact) => `${fact.label}: ${fact.value}`).join(", ");
</script>

<template>
  <ul v-if="level === 'region'" class="border-t border-[#dcdfe5]">
    <li v-for="item in territories" :key="item.id" class="border-b border-[#dcdfe5]">
      <NuxtLink
        :to="to(item.id)"
        :data-territory="item.id"
        :class="['flex h-[72px] items-center gap-5 text-xl font-semibold leading-tight transition-colors duration-150 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-copper-dark lg:h-[84px] lg:text-[21px] xl:h-[92px] xl:text-[25px]', active === undefined || active === item.id ? 'text-brand-navy' : 'text-[#8d929b]']"
        v-on="point(item.id)"
        @click.capture="tap($event, item.id)"
      >
        <span v-if="item.icon" :class="['animal size-[50px] shrink-0 transition-colors duration-150', active === undefined || active === item.id ? 'bg-brand-navy' : 'bg-[#a3a8b1]']" :style="{ '--animal': `url(/images/simred/regiones/${item.icon}.png)` }" aria-hidden="true" />
        <span>{{ item.name }}<span class="sr-only">. {{ summary(item) }}</span></span>
      </NuxtLink>
    </li>
  </ul>

  <!-- En orden alfabético de arriba abajo, columna por columna. -->
  <ul v-else-if="level === 'province'" class="grid gap-x-5 sm:grid-flow-col sm:grid-cols-2 xl:gap-x-9" :style="{ '--rows': Math.ceil(territories.length / 2) }">
    <li v-for="item in territories" :key="item.id" class="border-t border-[#dcdfe5]">
      <NuxtLink
        :to="to(item.id)"
        :data-territory="item.id"
        :class="['flex h-full min-h-16 items-center gap-[15px] py-1 text-[19px] leading-[1.15] text-brand-navy lg:max-xl:gap-2.5 lg:max-xl:text-base focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-copper-dark', active === item.id ? 'font-semibold' : 'font-medium']"
        v-on="point(item.id)"
        @click.capture="tap($event, item.id)"
      >
        <SitdEmblem :emblem="emblems.get(item.id)" :marked="active === item.id" class="size-[46px] lg:max-xl:size-10" />
        <span class="text-balance">{{ item.name }}<span class="sr-only">. {{ summary(item) }}</span></span>
      </NuxtLink>
    </li>
  </ul>

  <div v-else>
    <p v-if="!shown.length">No hay municipios con ese nombre. <button type="button" class="min-h-11 font-semibold underline underline-offset-4" @click="$emit('clear')">Borrar la búsqueda</button></p>
    <ul class="gap-x-5 sm:columns-2 xl:columns-3">
      <li v-for="group in groups" :key="group.id" class="break-inside-avoid pb-[22px]">
        <component :is="group.id ? NuxtLink : 'p'" :to="group.id && toProvince(group.id)" class="group flex min-h-11 items-center gap-2.5 text-[16.5px] font-semibold leading-[1.15] focus-visible:outline-2 focus-visible:outline-brand-copper-dark">
          <SitdEmblem :emblem="emblems.get(group.id ?? 0)" class="size-[34px]" />
          <span class="underline-offset-4 group-hover:underline"><span v-if="group.id" class="sr-only">Provincia </span>{{ group.name }}</span>
        </component>
        <ul class="mt-1">
          <li v-for="item in group.items" :key="item.id">
            <NuxtLink
              :to="to(item.id)"
              :data-territory="item.id"
              :class="['flex min-h-8 items-center rounded-[4px] px-2 py-1 text-[14.5px] leading-tight focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-copper-dark pointer-coarse:min-h-11', active === item.id ? 'bg-brand-navy font-semibold text-white' : 'text-[#3d434d]']"
              v-on="point(item.id)"
              @click.capture="tap($event, item.id)"
            ><span>{{ item.name }}<span class="sr-only">. {{ summary(item) }}</span></span></NuxtLink>
          </li>
        </ul>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.animal {
  mask: var(--animal) center / contain no-repeat;
}

@media (min-width: 40rem) {
  ul[style*="--rows"] {
    grid-template-rows: repeat(var(--rows), auto);
  }
}
</style>
