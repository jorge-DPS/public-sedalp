<script setup lang="ts">
import { assistanceItems } from "~/data/assistance";

useSeoMeta({
  title: "Asistencia técnica",
  description: "Materiales y acciones de asistencia técnica del Servicio Departamental de Autonomías de La Paz.",
});
</script>

<template>
  <div>
    <AssistanceHero />

    <section class="section-spacing bg-white" aria-labelledby="assistance-materials">
      <AppContainer>
        <h2 id="assistance-materials" class="text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">Material de asistencia técnica</h2>
        <p class="mt-3 max-w-[65ch] text-sm leading-7 text-body sm:text-base">
          Explora los materiales desarrollados como parte de las acciones de asistencia y fortalecimiento institucional.
        </p>
        <div class="mt-7 grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:mt-9 lg:grid-cols-3">
          <AssistanceImageCard v-for="item in assistanceItems" :id="'material-' + item.id" :key="item.id" :item="item" class="scroll-mt-24" />
        </div>
      </AppContainer>
    </section>
  </div>
</template>
