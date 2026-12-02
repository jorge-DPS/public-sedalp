<script setup lang="ts">
import type { LaravelResourceResponse } from '~/types/api'
import type { InvestmentProject } from '~/types/investment'
import { investmentCost, publicQueryInteger } from '~/utils/investment'
import { territoryLink } from '~/utils/maps/territory'

definePageMeta({ layout: 'observatorio', validate: (route) => !!publicQueryInteger(route.params.id) })
const route = useRoute()
const request = useApi<LaravelResourceResponse<InvestmentProject>>(() => '/public/investment/projects/' + route.params.id, { lazy: true })
const project = computed(() => request.data.value?.data)
const event = useRequestEvent()
if (import.meta.server) {
  await request
  if (request.error.value?.statusCode === 404 && event) setResponseStatus(event, 404)
}
useSeoMeta({ title: () => (project.value?.name || 'Proyecto') + ' · SIMRED' })
</script>

<template>
  <div class="bg-surface-soft">
    <div>
      <nav aria-label="Ruta de navegación" class="mb-5 text-xs text-heading">
        <NuxtLink to="/simred#inversion" class="underline underline-offset-4">Inversión en SIMRED</NuxtLink>
        <span class="mx-2" aria-hidden="true">/</span>
        <span aria-current="page">Proyecto</span>
      </nav>
      <p v-if="request.pending.value" role="status" class="text-sm">Cargando proyecto…</p>
      <div v-else-if="request.error.value" role="alert">
        <h1 class="text-3xl font-bold">{{ request.error.value.statusCode === 404 ? 'Proyecto no disponible' : 'No se pudo consultar el proyecto' }}</h1>
        <button v-if="request.error.value.statusCode !== 404" class="mt-4 min-h-11 font-semibold text-heading underline" type="button" @click="request.refresh()">Reintentar proyecto</button>
      </div>
      <template v-else-if="project">
        <h1 class="max-w-4xl text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{{ project.name }}</h1>
        <p v-if="project.source_code" class="mt-3 text-sm">{{ project.source_code }}</p>
        <dl class="mt-7 grid gap-px overflow-hidden rounded-lg border border-border-soft bg-border-soft sm:grid-cols-2 lg:grid-cols-3">
          <div class="bg-white p-5"><dt class="text-xs">Institución</dt><dd class="mt-1 font-semibold text-heading">{{ project.institution.name }}</dd></div>
          <div class="bg-white p-5"><dt class="text-xs">Costo total informado</dt><dd class="mt-1 font-semibold tabular-nums text-heading">{{ investmentCost(project.total_cost_bob) }}</dd></div>
          <div class="bg-white p-5"><dt class="text-xs">Estado</dt><dd class="mt-1 font-semibold text-heading">{{ project.project_status?.name ?? 'Sin clasificación' }}</dd></div>
          <div v-if="project.executing_unit" class="bg-white p-5"><dt class="text-xs">Unidad ejecutora</dt><dd class="mt-1 font-semibold text-heading">{{ project.executing_unit }}</dd></div>
          <div v-if="project.sector" class="bg-white p-5"><dt class="text-xs">Sector</dt><dd class="mt-1 font-semibold text-heading">{{ project.sector.name }}</dd></div>
          <div v-if="project.source_year" class="bg-white p-5"><dt class="text-xs">Año de la fuente</dt><dd class="mt-1 font-semibold text-heading">{{ project.source_year }}</dd></div>
        </dl>
        <div class="mt-8 grid gap-7 sm:grid-cols-2">
          <section v-if="project.provinces?.length" aria-labelledby="project-provinces">
            <h2 id="project-provinces" class="text-lg font-semibold">Provincias asociadas</h2>
            <ul class="mt-2 divide-y divide-border-soft">
              <li v-for="item in project.provinces" :key="item.id"><NuxtLink :to="territoryLink('provinces', item.id)" class="inline-flex min-h-11 items-center text-sm text-heading underline">{{ item.name }}</NuxtLink></li>
            </ul>
          </section>
          <section v-if="project.municipalities?.length" aria-labelledby="project-municipalities">
            <h2 id="project-municipalities" class="text-lg font-semibold">Municipios asociados</h2>
            <ul class="mt-2 divide-y divide-border-soft">
              <li v-for="item in project.municipalities" :key="item.id"><NuxtLink :to="territoryLink('municipalities', item.id)" class="inline-flex min-h-11 items-center text-sm text-heading underline">{{ item.name }}</NuxtLink></li>
            </ul>
          </section>
        </div>
      </template>
    </div>
  </div>
</template>
