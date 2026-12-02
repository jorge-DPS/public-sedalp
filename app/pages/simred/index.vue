<script setup lang="ts">
import InvestmentPanel from '~/components/simred/InvestmentPanel.vue'
import type { TerritoryLevel } from '~/types/territory'
import { territoryLevelKeys, territoryLevels } from '~/utils/maps/territory'

definePageMeta({ layout: 'observatorio' })

useSeoMeta({
  title: 'SIMRED · Observatorio territorial',
  description: 'Explora las regiones, provincias y municipios de La Paz y consulta la inversión pública publicada.',
})

const route = useRoute()
const catalogs = {
  regions: useTerritoryCatalog('regions'),
  provinces: useTerritoryCatalog('provinces'),
  municipalities: useMunicipalityCatalog(),
}
const level = computed<TerritoryLevel>(() => territoryLevelKeys.find((key) => territoryLevels[key].path === route.query.vista) ?? 'regions')
const current = computed(() => catalogs[level.value])
const catalog = computed(() => current.value.data.value ?? [])
const catalogIds = computed(() => current.value.data.value?.map((item) => item.id))
const highlighted = shallowRef<number>()
watch(level, () => { highlighted.value = undefined })
</script>

<template>
  <div>
    <SimredHero />

    <section id="explorar" class="scroll-mt-24 py-5 sm:py-6" aria-labelledby="explorar-title">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 id="explorar-title" class="text-lg font-semibold tracking-tight sm:text-xl">Explorar La Paz</h2>
        <nav aria-label="Perspectiva territorial" class="grid w-full grid-cols-3 gap-1.5 sm:w-auto sm:gap-2">
          <NuxtLink
            v-for="key in territoryLevelKeys"
            :key="key"
            :to="{ path: '/simred', query: { ...route.query, vista: territoryLevels[key].path } }"
            :aria-current="level === key ? 'true' : undefined"
            :class="level === key ? 'border-brand-navy bg-brand-navy text-white' : 'border-border-soft bg-white text-heading hover:border-brand-navy'"
            class="flex min-h-10 items-center justify-center rounded-md border px-2 text-center text-xs font-semibold sm:px-3"
          >
            {{ territoryLevels[key].label }}
          </NuxtLink>
        </nav>
      </div>

      <dl class="mb-4 grid grid-cols-3 gap-2 sm:gap-3" aria-label="Catálogo territorial">
        <div v-for="key in territoryLevelKeys" :key="key" class="min-w-0 rounded-md border border-border-soft border-t-2 border-t-brand-copper bg-white px-2.5 py-2 sm:px-4">
          <dt class="break-words text-xs font-medium text-body">{{ territoryLevels[key].label }}</dt>
          <dd class="mt-0.5 text-xl font-semibold tabular-nums text-heading">{{ catalogs[key].data.value?.length ?? '—' }}</dd>
        </div>
      </dl>

      <div class="grid overflow-hidden rounded-lg border border-border-soft bg-white md:grid-cols-[minmax(0,1fr)_minmax(13rem,29%)]">
        <TerritoryMap :key="level" :level="level" :catalog-ids="catalogIds" :highlighted="highlighted" />
        <div class="min-w-0 border-t border-border-soft md:border-t-0 md:border-l">
          <TerritoryDirectory
            :key="level"
            :level="level"
            :items="catalog"
            label="Directorio territorial"
            :loading="current.status.value === 'pending' || current.status.value === 'idle'"
            :error="!!current.error.value"
            colored
            @retry="current.refresh()"
            @highlight="highlighted = $event"
          />
        </div>
      </div>
    </section>

    <div id="inversion" class="scroll-mt-24 border-t border-border-soft py-6 sm:py-8">
      <InvestmentPanel />
    </div>

    <section id="metodologia" class="scroll-mt-24 border-t border-border-soft py-6 sm:py-8" aria-labelledby="methodology-title">
      <h2 id="methodology-title" class="text-xl font-semibold tracking-tight">Metodología y fuentes</h2>
      <dl class="mt-3 grid gap-4 text-sm leading-6 sm:grid-cols-3">
        <div>
          <dt class="font-semibold text-heading">Catálogo territorial</dt>
          <dd class="mt-0.5">SEDALP publica los vínculos oficiales de cada municipio con su región y su provincia.</dd>
        </div>
        <div>
          <dt class="font-semibold text-heading">Cartografía</dt>
          <dd class="mt-0.5">Los límites corresponden a las versiones publicadas por SEDALP. El mapa base proviene de OpenStreetMap.</dd>
        </div>
        <div>
          <dt class="font-semibold text-heading">Inversión</dt>
          <dd class="mt-0.5">Las cifras representan el costo total informado. Un proyecto puede beneficiar a varios territorios y aparecer en sus fichas. El total general lo cuenta una vez.</dd>
        </div>
      </dl>
    </section>
  </div>
</template>
