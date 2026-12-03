<script setup lang="ts">
import { institutionalPillars } from "~/config/home";
</script>

<template>
  <section id="institucional" class="scroll-mt-24 border-b border-border-soft bg-white py-8 sm:py-11" aria-labelledby="institutional-title">
    <AppContainer class="grid items-start gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
      <div>
        <h2 id="institutional-title" class="text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">Sobre SEDALP</h2>
        <p class="mt-3 max-w-[56ch] text-sm leading-6 text-body sm:text-base sm:leading-7">
          Acompañamos a los gobiernos autónomos municipales e indígena originario campesinos mediante asistencia técnica, planificación y herramientas estratégicas.
        </p>
      </div>

      <dl class="divide-y divide-border-soft border-y border-border-soft">
        <div v-for="pillar in institutionalPillars" :key="pillar.id" class="grid gap-1.5 py-4 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-3">
          <dt class="text-base font-semibold text-heading">{{ pillar.title }}</dt>
          <dd class="max-w-[66ch] text-sm leading-6 text-body">{{ pillar.description }}</dd>
        </div>
      </dl>
    </AppContainer>
  </section>
</template>
