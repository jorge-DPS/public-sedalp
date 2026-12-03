<script setup lang="ts">
import { ArrowRight } from "@lucide/vue";
import { assistanceItems } from "~/data/assistance";

const featuredAssistance = assistanceItems.slice(0, 3);
</script>

<template>
  <section id="asistencia-tecnica" class="scroll-mt-24 border-b border-border-soft bg-white py-8 sm:py-11" aria-labelledby="home-assistance-title">
    <AppContainer class="grid items-start gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
      <div>
        <h2 id="home-assistance-title" class="text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">Asistencia técnica</h2>
        <p class="mt-3 max-w-[56ch] text-sm leading-6 text-body sm:text-base sm:leading-7">
          Materiales de apoyo para la planificación, la gestión municipal y el fortalecimiento de las autonomías.
        </p>
        <NuxtLink to="/asistencia-tecnica" class="mt-2 inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-heading underline decoration-brand-copper-dark underline-offset-5 hover:decoration-2">
          Ver todos los materiales
          <ArrowRight :size="16" :stroke-width="1.75" aria-hidden="true" />
        </NuxtLink>
      </div>

      <ul class="divide-y divide-border-soft border-y border-border-soft">
        <li v-for="item in featuredAssistance" :key="item.id">
          <NuxtLink
            :to="'/asistencia-tecnica#material-' + item.id"
            class="flex min-h-11 items-center justify-between gap-3 py-3 text-sm font-semibold text-heading underline-offset-4 hover:underline sm:text-base"
          >
            {{ item.title }}
            <ArrowRight :size="17" :stroke-width="1.75" class="shrink-0 text-brand-copper-dark" aria-hidden="true" />
          </NuxtLink>
        </li>
      </ul>
    </AppContainer>
  </section>
</template>
