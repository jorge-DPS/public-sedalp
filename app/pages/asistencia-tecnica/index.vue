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

    <section class="bg-white py-7 sm:py-10" aria-labelledby="assistance-materials">
      <AppContainer class="grid items-start gap-6 lg:grid-cols-[minmax(0,0.32fr)_minmax(0,1fr)] lg:gap-9">
        <div class="lg:sticky lg:top-24">
          <h2 id="assistance-materials" class="text-xl font-semibold tracking-[-0.025em] sm:text-2xl">Materiales de consulta</h2>
          <nav aria-label="Índice de materiales" class="mt-3 border-y border-border-soft">
            <ul class="divide-y divide-border-soft">
              <li v-for="item in assistanceItems" :key="item.id">
                <a :href="'#material-' + item.id" class="flex min-h-11 items-center py-2 text-sm font-medium text-heading underline-offset-4 hover:underline">
                  {{ item.title }}
                </a>
              </li>
            </ul>
          </nav>
        </div>
        <ul class="grid min-w-0 grid-cols-1 items-start gap-5 sm:grid-cols-2">
          <li v-for="item in assistanceItems" :id="'material-' + item.id" :key="item.id" class="min-w-0 scroll-mt-24" tabindex="-1">
            <AssistanceImageCard :item="item" />
          </li>
        </ul>
      </AppContainer>
    </section>
  </div>
</template>
