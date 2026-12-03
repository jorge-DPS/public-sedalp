<script setup lang="ts">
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
  if (item.region && route.query.region === String(item.region.id)) {
    return { origin: { level: 'regions', id: item.region.id }, territory: item.region }
  }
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
const publishedDocumentsId = shallowRef<number>()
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
        <NuxtLink :to="{ path: '/simred', query: { vista: 'municipios' } }" class="underline underline-offset-4">Municipios</NuxtLink>
      </nav>
      <h1 class="text-balance text-2xl font-semibold leading-tight tracking-[-0.03em] sm:text-3xl">{{ municipality?.name ?? 'Ficha municipal' }}</h1>
      <template v-if="municipality">
        <dl class="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-body" aria-label="Ubicación y código oficial">
          <div v-if="municipality.province" class="flex flex-wrap items-baseline gap-x-1.5">
            <dt>Provincia</dt>
            <dd><NuxtLink :to="territoryLink('provinces', municipality.province.id)" class="font-medium text-heading underline underline-offset-4">{{ municipality.province.name }}</NuxtLink></dd>
          </div>
          <div v-if="municipality.region" class="flex flex-wrap items-baseline gap-x-1.5">
            <dt>Región</dt>
            <dd><NuxtLink :to="territoryLink('regions', municipality.region.id)" class="font-medium text-heading underline underline-offset-4">{{ municipality.region.name }}</NuxtLink></dd>
          </div>
          <div v-if="municipality.official_code" class="flex items-baseline gap-1.5">
            <dt>Código oficial</dt><dd class="font-medium tabular-nums text-heading">{{ municipality.official_code }}</dd>
          </div>
        </dl>
        <nav class="mt-2 flex flex-wrap gap-x-5 text-sm" aria-label="Secciones de la ficha municipal">
          <a href="#municipal-authorities" class="inline-flex min-h-10 items-center font-semibold text-heading underline underline-offset-4">Ver autoridades municipales</a>
          <a href="#inversion-municipal" class="inline-flex min-h-10 items-center font-semibold text-heading underline underline-offset-4">Ver inversión</a>
          <a v-if="publishedDocumentsId === id" href="#municipal-poas" class="inline-flex min-h-10 items-center font-semibold text-heading underline underline-offset-4">Ver documentos</a>
        </nav>
      </template>
    </header>

    <div v-if="failed" class="py-8" role="alert">
      <h2 class="text-xl font-semibold">{{ missing ? 'Territorio no encontrado' : 'No se pudo consultar la ficha territorial' }}</h2>
      <NuxtLink v-if="missing" :to="{ path: '/simred', query: { vista: 'municipios' } }" class="mt-3 inline-flex min-h-11 items-center font-semibold text-heading underline">Volver a municipios</NuxtLink>
      <button v-else type="button" class="min-h-11 font-semibold text-heading underline" @click="request.refresh()">Reintentar</button>
    </div>

    <template v-else>
      <div class="grid min-w-0 items-start gap-5 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,32%)] lg:gap-6">
        <section class="min-w-0 overflow-hidden border border-border-soft bg-white" aria-label="Mapa y selector municipal">
          <TerritoryMap level="municipalities" :territory-id="id" compact />
          <div v-if="municipality" class="border-t border-border-soft p-4">
            <MunicipalitySelector
              :key="selectorKey"
              :municipality-id="id"
              :municipality-name="municipality.name"
              :origin="originGroup?.origin"
              :group-name="originGroup?.territory.name"
            />
          </div>
          <p v-else class="border-t border-border-soft p-4 text-sm" role="status">Cargando ficha territorial…</p>
        </section>

        <MunicipalityGovernment v-if="municipality" :key="id" :municipality-id="id" />
        <p v-else class="rounded-lg border border-border-soft bg-white p-4 text-sm" role="status">Cargando autoridades municipales…</p>
      </div>

      <template v-if="municipality">
        <div id="inversion-municipal" tabindex="-1" class="scroll-mt-24 border-t border-border-soft py-6 sm:py-8">
          <InvestmentPanel :key="id" :scope="scope" />
        </div>
        <MunicipalityPublishedContent :key="id" :municipality-id="id" @availability="publishedDocumentsId = $event" />
      </template>
    </template>
  </div>
</template>
