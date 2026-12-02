<script setup lang="ts">
import { ArrowRight } from "@lucide/vue";
</script>

<template>
  <section id="simred" class="section-spacing scroll-mt-20 border-y border-border-soft bg-brand-cream" aria-labelledby="home-simred-title">
    <AppContainer class="grid gap-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center lg:gap-12">
      <div>
        <h2 id="home-simred-title" class="text-balance text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
          SIMRED
        </h2>
        <p class="mt-2 text-base font-semibold text-heading">Sistema de Información Municipal y Regional</p>
        <p class="mt-4 max-w-[54ch] text-sm leading-7 text-body sm:text-base">
          Explora el departamento de La Paz por regiones, provincias y municipios. Consulta la cartografía publicada y los proyectos de inversión vinculados a cada territorio.
        </p>
        <BaseButton to="/simred" class="mt-6">
          Explorar el territorio
          <ArrowRight :size="18" :stroke-width="1.75" aria-hidden="true" />
        </BaseButton>
      </div>

      <div class="min-w-0 overflow-hidden rounded-card border border-border-soft bg-white">
        <LazySimredMapPreview hydrate-on-visible />
      </div>
    </AppContainer>
  </section>
</template>
