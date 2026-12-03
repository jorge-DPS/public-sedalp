<script setup lang="ts">
import InvestmentPanel from '~/components/simred/InvestmentPanel.vue'
import type { MunicipalityOrigin, TerritoryGroup } from '~/types/territory'
import { territoryLevels, territoryScope } from '~/utils/maps/territory'

const props = defineProps<{ level: TerritoryGroup; id: number }>()
const scope = territoryScope(props.level, props.id)
const origin: MunicipalityOrigin = { level: props.level, id: props.id }
const catalog = useTerritoryCatalog(props.level)
const members = useMunicipalityCatalog(scope)
const highlighted = shallowRef<number>()
const territory = computed(() => catalog.data.value?.find((item) => item.id === props.id))
const missing = computed(() => catalog.status.value === 'success' && !territory.value)
const memberIds = computed(() => members.data.value?.map((item) => item.id) ?? [])
const levelLabel = territoryLevels[props.level].label
const event = useRequestEvent()

if (import.meta.server) {
  await catalog
  if (missing.value && event) setResponseStatus(event, 404)
}

useSeoMeta({
  title: () => (territory.value?.name ?? levelLabel) + ' · SIMRED',
  description: () => territory.value ? 'Consulta territorial e inversión pública de ' + territory.value.name + '.' : 'Consulta territorial de La Paz.',
})
</script>

<template>
  <div>
    <header class="border-b border-border-soft pb-4">
      <nav aria-label="Ruta de navegación" class="mb-2 flex flex-wrap items-center gap-2 text-xs text-heading">
        <NuxtLink to="/simred" class="underline underline-offset-4">SIMRED</NuxtLink>
        <span aria-hidden="true">/</span>
        <NuxtLink :to="{ path: '/simred', query: { vista: territoryLevels[level].path } }" class="underline underline-offset-4">{{ levelLabel }}</NuxtLink>
        <template v-if="territory">
          <span aria-hidden="true">/</span>
          <span aria-current="page">{{ territory.name }}</span>
        </template>
      </nav>
      <h1 class="text-balance text-2xl font-semibold leading-tight tracking-[-0.03em] sm:text-3xl">{{ territory?.name ?? levelLabel }}</h1>
      <div v-if="territory" class="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
        <p class="text-sm text-body">{{ level === 'regions' ? 'Región' : 'Provincia' }} del departamento de La Paz</p>
        <nav class="flex flex-wrap gap-x-4 text-sm font-semibold" aria-label="Secciones de la ficha territorial">
          <a href="#municipios-territorio" class="inline-flex min-h-10 items-center text-heading underline underline-offset-4">Municipios</a>
          <a href="#inversion-territorial" class="inline-flex min-h-10 items-center text-heading underline underline-offset-4">Inversión</a>
        </nav>
      </div>
    </header>

    <div v-if="missing || catalog.error.value" class="py-8" role="alert">
      <h2 class="text-xl font-semibold">{{ missing ? 'Territorio no encontrado' : 'No se pudo consultar la ficha territorial' }}</h2>
      <NuxtLink v-if="missing" to="/simred" class="mt-2 inline-flex min-h-11 items-center font-semibold text-heading underline">Volver al observatorio</NuxtLink>
      <button v-else type="button" class="min-h-11 font-semibold text-heading underline" @click="catalog.refresh()">Reintentar</button>
    </div>
    <p v-else-if="!territory" class="py-6 text-sm" role="status">Cargando ficha territorial…</p>

    <template v-else>
      <section class="py-4 sm:py-5" aria-labelledby="territory-map-heading">
        <h2 id="territory-map-heading" class="sr-only">Cartografía y municipios</h2>
        <div class="grid overflow-hidden border border-border-soft bg-white md:grid-cols-[minmax(0,1fr)_minmax(14rem,30%)]">
          <TerritoryMap :level="level" :territory-id="id" :member-ids="memberIds" :highlighted="highlighted" :member-origin="origin" />
          <div id="municipios-territorio" class="min-w-0 scroll-mt-24 border-t border-border-soft md:border-t-0 md:border-l" tabindex="-1">
            <TerritoryDirectory
              level="municipalities"
              :items="members.data.value ?? []"
              :origin="origin"
              label="Municipios"
              :loading="members.status.value === 'pending' || members.status.value === 'idle'"
              :error="!!members.error.value"
              colored
              @retry="members.refresh()"
              @highlight="highlighted = $event"
            />
          </div>
        </div>
      </section>

      <div id="inversion-territorial" class="scroll-mt-24 border-t border-border-soft py-6 sm:py-8" tabindex="-1">
        <InvestmentPanel :scope="scope" />
      </div>
    </template>
  </div>
</template>
