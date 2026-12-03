<script setup lang="ts">
import { ArrowRight } from "@lucide/vue";
</script>

<template>
  <section id="simred" class="scroll-mt-24 border-b border-border-soft bg-surface-soft py-8 sm:py-11" aria-labelledby="home-simred-title">
    <AppContainer class="grid items-start gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
      <div>
        <h2 id="home-simred-title" class="text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
          Observatorio territorial SIMRED
        </h2>
        <p class="mt-3 max-w-[56ch] text-sm leading-6 text-body sm:text-base sm:leading-7">
          Consulta mapas, inversión pública, autoridades y documentos de los municipios del departamento de La Paz.
        </p>
        <ul class="mt-4 max-w-[35rem] divide-y divide-border-soft border-y border-border-soft">
          <li>
            <NuxtLink to="/simred" class="flex min-h-11 items-center justify-between gap-3 py-2 text-sm font-semibold text-heading underline-offset-4 hover:underline">
              Explorar el territorio
              <ArrowRight :size="17" :stroke-width="1.75" class="shrink-0 text-brand-copper-dark" aria-hidden="true" />
            </NuxtLink>
          </li>
          <li>
            <NuxtLink to="/simred#inversion" class="flex min-h-11 items-center justify-between gap-3 py-2 text-sm font-semibold text-heading underline-offset-4 hover:underline">
              Consultar inversiones
              <ArrowRight :size="17" :stroke-width="1.75" class="shrink-0 text-brand-copper-dark" aria-hidden="true" />
            </NuxtLink>
          </li>
          <li>
            <NuxtLink to="/simred/cartografia" class="flex min-h-11 items-center justify-between gap-3 py-2 text-sm font-semibold text-heading underline-offset-4 hover:underline">
              Ver capas temáticas
              <ArrowRight :size="17" :stroke-width="1.75" class="shrink-0 text-brand-copper-dark" aria-hidden="true" />
            </NuxtLink>
          </li>
        </ul>
      </div>

      <div class="min-w-0 overflow-hidden border border-border-soft bg-white">
        <LazySimredMapPreview hydrate-on-visible />
      </div>
    </AppContainer>
  </section>
</template>
