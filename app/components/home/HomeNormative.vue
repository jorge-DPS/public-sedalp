<script setup lang="ts">
import { normativeDocuments } from "~/data/normative";
</script>

<template>
  <section id="normativa" class="scroll-mt-24 border-b border-border-soft bg-surface-soft py-8 sm:py-11" aria-labelledby="normative-title">
    <AppContainer class="grid items-start gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12">
      <div>
        <h2 id="normative-title" class="text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">Normativa</h2>
        <p class="mt-3 max-w-[56ch] text-sm leading-6 text-body sm:text-base sm:leading-7">
          Leyes, guías y documentos técnicos del marco legal de la autonomía municipal, departamental e indígena originaria campesina en Bolivia.
        </p>
      </div>
      <NormativeCarousel :documents="normativeDocuments" />
    </AppContainer>
  </section>
</template>
