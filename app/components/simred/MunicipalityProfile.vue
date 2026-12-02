<script setup lang="ts">
import { ChartNoAxesCombined, Landmark } from '@lucide/vue'
import MunicipalityGovernment from '~/components/simred/MunicipalityGovernment.vue'
import MunicipalitySelector from '~/components/simred/MunicipalitySelector.vue'
import MunicipalityPublishedContent from '~/components/simred/MunicipalityPublishedContent.vue'
import InvestmentPanel from '~/components/simred/InvestmentPanel.vue'
import type { LaravelResourceResponse } from '~/types/api'
import type { Municipality, MunicipalityOrigin, Territory } from '~/types/territory'
import { territoryLink, territoryScope } from '~/utils/maps/territory'

const props = defineProps<{ id: number }>()
const route = useRoute()
const request = useApi<LaravelResourceResponse<Municipality>>(() => '/public/municipalities/' + props.id, { lazy: true })
const municipality = computed(() => {
  const item = request.data.value?.data
  return item?.id === props.id ? item : undefined
})
const failed = computed(() => !municipality.value && request.status.value === 'error')
const missing = computed(() => failed.value && request.error.value?.statusCode === 404)
const originGroup = computed<{ origin: MunicipalityOrigin; territory: Territory } | undefined>(() => {
  const item = municipality.value
  if (!item) return
  if (item.province && route.query.provincia === String(item.province.id)) {
    return { origin: { level: 'provinces', id: item.province.id }, territory: item.province }
  }
  if (item.region) {
    return { origin: { level: 'regions', id: item.region.id }, territory: item.region }
  }
  if (item.province) {
    return { origin: { level: 'provinces', id: item.province.id }, territory: item.province }
  }
})
const selectorKey = computed(() => originGroup.value ? originGroup.value.origin.level + ':' + originGroup.value.origin.id : 'municipal-catalog')
const scope = computed(() => territoryScope('municipalities', props.id))
const event = useRequestEvent()

if (import.meta.server) {
  await request
  if (missing.value && event) setResponseStatus(event, 404)
}

useSeoMeta({
  title: () => (municipality.value?.name ?? 'Ficha municipal') + ' · SIMRED',
  description: () => municipality.value ? 'Cartografía, autoridades e inversión pública de ' + municipality.value.name + '.' : 'Consulta municipal en el observatorio SIMRED.',
})
</script>

<template>
  <div>
    <header class="border-b border-border-soft pb-4">
      <nav aria-label="Ruta de navegación" class="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-heading">
        <NuxtLink to="/simred" class="underline underline-offset-4">SIMRED</NuxtLink>
        <span aria-hidden="true">/</span>
        <NuxtLink
          :to="originGroup ? territoryLink(originGroup.origin.level, originGroup.origin.id) : { path: '/simred', query: { vista: 'municipios' } }"
          class="underline underline-offset-4"
        >{{ originGroup?.territory.name ?? 'Municipios' }}</NuxtLink>
        <template v-if="municipality">
          <span aria-hidden="true">/</span>
          <span aria-current="page">{{ municipality.name }}</span>
        </template>
      </nav>
      <h1 class="text-balance text-2xl font-semibold leading-tight tracking-[-0.04em] sm:text-3xl">{{ municipality?.name ?? 'Ficha municipal' }}</h1>
      <div v-if="municipality" class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <NuxtLink :to="{ query: route.query, hash: '#municipal-authorities' }" class="flex min-h-9 items-center gap-1.5 font-medium text-heading underline underline-offset-4">
          <Landmark class="size-4 text-brand-copper-dark" aria-hidden="true" /> Ver autoridades municipales
        </NuxtLink>
        <NuxtLink :to="{ query: route.query, hash: '#inversion-municipal' }" class="flex min-h-9 items-center gap-1.5 font-medium text-heading underline underline-offset-4">
          <ChartNoAxesCombined class="size-4 text-brand-copper-dark" aria-hidden="true" /> Ver inversión
        </NuxtLink>
      </div>
    </header>

    <div v-if="failed" class="py-8" role="alert">
      <h2 class="text-xl font-semibold">{{ missing ? 'Territorio no encontrado' : 'No se pudo consultar la ficha territorial' }}</h2>
      <NuxtLink v-if="missing" :to="{ path: '/simred', query: { vista: 'municipios' } }" class="mt-3 inline-flex min-h-11 items-center font-semibold text-heading underline">Volver a municipios</NuxtLink>
      <button v-else type="button" class="min-h-11 font-semibold text-heading underline" @click="request.refresh()">Reintentar</button>
    </div>

    <template v-else>
      <div class="grid min-w-0 items-start gap-4 py-5 lg:gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(17rem,32%)]">
        <section class="min-w-0 overflow-hidden rounded-lg border border-border-soft bg-white" aria-label="Mapa y selector municipal">
          <TerritoryMap level="municipalities" :territory-id="id" compact />
          <div v-if="municipality" class="grid gap-3 border-t border-border-soft p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-start">
            <MunicipalitySelector
              :key="selectorKey"
              :municipality-id="id"
              :municipality-name="municipality.name"
              :origin="originGroup?.origin"
              :group-name="originGroup?.territory.name"
            />
            <dl class="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1.5 text-xs">
              <template v-if="municipality.official_code">
                <dt>Código oficial</dt><dd class="font-medium text-heading">{{ municipality.official_code }}</dd>
              </template>
              <template v-if="municipality.province">
                <dt>Provincia</dt><dd><NuxtLink :to="territoryLink('provinces', municipality.province.id)" class="font-medium text-heading underline">{{ municipality.province.name }}</NuxtLink></dd>
              </template>
              <template v-if="municipality.region">
                <dt>Región</dt><dd><NuxtLink :to="territoryLink('regions', municipality.region.id)" class="font-medium text-heading underline">{{ municipality.region.name }}</NuxtLink></dd>
              </template>
            </dl>
          </div>
          <p v-else class="border-t border-border-soft p-4 text-sm" role="status">Cargando ficha territorial…</p>
        </section>

        <MunicipalityGovernment v-if="municipality" :key="id" :municipality-id="id" />
        <p v-else class="rounded-lg border border-border-soft bg-white p-4 text-sm" role="status">Cargando autoridades municipales…</p>
      </div>

      <template v-if="municipality">
        <div id="inversion-municipal" class="scroll-mt-24 border-t border-border-soft py-6 sm:py-8">
          <InvestmentPanel :key="id" :scope="scope" />
        </div>
        <MunicipalityPublishedContent :key="id" :municipality-id="id" />
      </template>
    </template>
  </div>
</template>
