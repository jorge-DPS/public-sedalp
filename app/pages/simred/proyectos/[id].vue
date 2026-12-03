<script setup lang="ts">
import type { LaravelResourceResponse } from '~/types/api'
import type { InvestmentProject } from '~/types/investment'
import { investmentCost, publicQueryInteger } from '~/utils/investment'
import { territoryLink } from '~/utils/maps/territory'

definePageMeta({ layout: 'observatorio', validate: (route) => !!publicQueryInteger(route.params.id) })
const route = useRoute()
const request = useApi<LaravelResourceResponse<InvestmentProject>>(() => '/public/investment/projects/' + route.params.id, { lazy: true })
const project = computed(() => {
  const item = request.data.value?.data
  return item?.id === publicQueryInteger(route.params.id) ? item : undefined
})
const event = useRequestEvent()
if (import.meta.server) {
  await request
  if (request.error.value?.statusCode === 404 && event) setResponseStatus(event, 404)
}
useSeoMeta({ title: () => (project.value?.name || 'Proyecto') + ' · SIMRED' })
</script>

<template>
  <div>
    <nav aria-label="Ruta de navegación" class="mb-3 text-xs text-heading">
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
      <dl class="mt-5 divide-y divide-border-soft border-y border-border-soft" aria-label="Datos del proyecto">
        <div class="grid gap-1 py-2.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4"><dt class="text-sm text-muted">Institución</dt><dd class="text-sm font-semibold text-heading">{{ project.institution.name }}</dd></div>
        <div class="grid gap-1 py-2.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4"><dt class="text-sm text-muted">Costo total informado</dt><dd class="text-sm font-semibold tabular-nums text-heading">{{ investmentCost(project.total_cost_bob) }}</dd></div>
        <div class="grid gap-1 py-2.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4"><dt class="text-sm text-muted">Estado</dt><dd class="text-sm font-semibold text-heading">{{ project.project_status?.name ?? 'Sin clasificación' }}</dd></div>
        <div v-if="project.executing_unit" class="grid gap-1 py-2.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4"><dt class="text-sm text-muted">Unidad ejecutora</dt><dd class="text-sm font-semibold text-heading">{{ project.executing_unit }}</dd></div>
        <div v-if="project.sector" class="grid gap-1 py-2.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4"><dt class="text-sm text-muted">Sector</dt><dd class="text-sm font-semibold text-heading">{{ project.sector.name }}</dd></div>
        <div v-if="project.strategic_axis" class="grid gap-1 py-2.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4"><dt class="text-sm text-muted">Eje estratégico</dt><dd class="text-sm font-semibold text-heading">{{ project.strategic_axis.name }}</dd></div>
        <div v-if="project.intervention_type" class="grid gap-1 py-2.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4"><dt class="text-sm text-muted">Tipo de intervención</dt><dd class="text-sm font-semibold text-heading">{{ project.intervention_type.name }}</dd></div>
        <div v-if="project.source_year" class="grid gap-1 py-2.5 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4"><dt class="text-sm text-muted">Año de la fuente</dt><dd class="text-sm font-semibold text-heading">{{ project.source_year }}</dd></div>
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
</template>
