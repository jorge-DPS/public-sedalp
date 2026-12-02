<script setup lang="ts">
definePageMeta({ layout: 'observatorio' })
useSeoMeta({
  title: 'Capas temáticas de SIMRED',
  description: 'Consulta las capas geográficas publicadas por el Servicio Departamental de Autonomías de La Paz.',
})
</script>

<template>
  <div class="bg-surface-soft">
    <div>
      <nav aria-label="Ruta de navegación" class="mb-5 text-xs text-heading">
        <NuxtLink to="/simred" class="underline underline-offset-4">SIMRED</NuxtLink>
        <span class="mx-2" aria-hidden="true">/</span>
        <span aria-current="page">Capas temáticas</span>
      </nav>
      <h1 class="text-balance text-2xl font-semibold tracking-tight sm:text-3xl">Capas cartográficas</h1>
      <p class="mb-7 mt-3 max-w-2xl text-sm leading-7">Selecciona las capas publicadas que quieres consultar en el mapa.</p>
      <SimredMapShell />
    </div>
  </div>
</template>
