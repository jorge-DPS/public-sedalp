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

    <section id="explorar" tabindex="-1" class="scroll-mt-24 pb-6 pt-3 sm:pt-4" aria-labelledby="explorar-title">
      <div class="mb-3 flex flex-wrap items-center justify-between gap-x-4">
        <h2 id="explorar-title" class="sr-only">Explorar La Paz</h2>
        <nav aria-label="Perspectiva territorial" class="flex flex-wrap gap-x-4 sm:gap-x-6">
          <NuxtLink
            v-for="key in territoryLevelKeys"
            :key="key"
            :to="{ path: '/simred', query: { ...route.query, vista: territoryLevels[key].path } }"
            :aria-current="level === key ? 'true' : undefined"
            :class="level === key ? 'border-brand-copper-dark font-semibold text-heading' : 'border-transparent font-medium text-body hover:border-border-soft hover:text-heading'"
            class="flex min-h-11 items-center justify-center border-b-2 text-center text-sm"
          >
            {{ territoryLevels[key].label }}
          </NuxtLink>
        </nav>
        <a href="#directorio-territorial" class="inline-flex min-h-10 items-center text-xs font-semibold text-heading underline underline-offset-4 md:hidden">Buscar en el directorio</a>
      </div>

      <div class="grid overflow-hidden border border-border-soft md:grid-cols-[minmax(0,1fr)_minmax(14rem,30%)]">
        <TerritoryMap :key="level" :level="level" :catalog-ids="catalogIds" :highlighted="highlighted" />
        <div id="directorio-territorial" class="min-w-0 scroll-mt-24 border-t border-border-soft md:border-t-0 md:border-l" tabindex="-1">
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

      <dl class="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-body" aria-label="Catálogo territorial">
        <div v-for="key in territoryLevelKeys" :key="key" class="flex items-baseline gap-1.5">
          <dt class="order-2">{{ territoryLevels[key].label }}</dt>
          <dd class="font-semibold tabular-nums text-heading">{{ catalogs[key].data.value?.length ?? '—' }}</dd>
        </div>
      </dl>
    </section>

    <div id="inversion" tabindex="-1" class="scroll-mt-24 border-t border-border-soft py-6 sm:py-8">
      <InvestmentPanel />
    </div>

    <section id="metodologia" tabindex="-1" class="scroll-mt-24 border-t border-border-soft py-6 sm:py-8" aria-labelledby="methodology-title">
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
