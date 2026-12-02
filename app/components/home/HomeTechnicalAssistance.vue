<script setup lang="ts">
import { ArrowRight } from "@lucide/vue";
import { assistanceItems } from "~/data/assistance";

const featuredAssistance = assistanceItems.slice(0, 3);
</script>

<template>
  <section id="asistencia-tecnica" class="section-spacing scroll-mt-20 bg-white" aria-labelledby="home-assistance-title">
    <AppContainer>
      <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div class="max-w-2xl">
          <h2 id="home-assistance-title" class="text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">Asistencia técnica</h2>
          <p class="mt-3 text-sm leading-7 text-body sm:text-base">
            Brindamos acompañamiento técnico a gobiernos municipales y regionales en planificación, gestión financiera e institucional y ejecución de proyectos.
          </p>
        </div>
        <NuxtLink to="/asistencia-tecnica" class="inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-button text-sm font-semibold text-brand-navy underline-offset-4 hover:underline">
          Ver todos los materiales
          <ArrowRight :size="17" :stroke-width="1.75" aria-hidden="true" />
        </NuxtLink>
      </div>

      <div class="mt-6 grid gap-5 sm:grid-cols-2 lg:mt-8 lg:grid-cols-3">
        <AssistanceImageCard v-for="item in featuredAssistance" :key="item.id" :item="item" preview />
      </div>
    </AppContainer>
  </section>
</template>
