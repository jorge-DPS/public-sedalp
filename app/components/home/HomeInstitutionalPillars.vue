<script setup lang="ts">
import { institutionalPillars } from "~/config/home";
</script>

<template>
  <section id="institucional" class="section-spacing scroll-mt-20 bg-white" aria-labelledby="institutional-title">
    <AppContainer>
      <div class="grid gap-3 md:grid-cols-[1fr_1fr] md:items-end md:gap-10">
        <h2 id="institutional-title" class="text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
          Bases de nuestra gestión departamental
        </h2>
        <p class="max-w-[60ch] text-sm leading-7 text-body sm:text-base">
          Acompañamos a los gobiernos autónomos municipales e indígena originario campesinos mediante asistencia técnica, planificación y herramientas estratégicas.
        </p>
      </div>

      <div class="mt-7 grid gap-6 md:mt-10 md:grid-cols-3 md:gap-8">
        <InstitutionalPillarCard
          v-for="pillar in institutionalPillars"
          :key="pillar.id"
          :title="pillar.title"
          :description="pillar.description"
          :icon="pillar.icon"
        />
      </div>
    </AppContainer>
  </section>
</template>
