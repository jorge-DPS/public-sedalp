<script setup lang="ts">
import { normativeDocuments } from "~/data/normative";
</script>

<template>
  <section id="normativa" class="section-spacing scroll-mt-20 border-y border-border-soft bg-surface-soft" aria-labelledby="normative-title">
    <AppContainer>
      <h2 id="normative-title" class="text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">Normativa</h2>
      <p class="mt-3 max-w-[66ch] text-sm leading-7 text-body sm:text-base">
        Documentos del marco legal de la autonomía municipal, departamental e indígena originaria campesina en el Estado Plurinacional de Bolivia.
      </p>
      <NormativeCarousel :documents="normativeDocuments" class="mt-6" />
    </AppContainer>
  </section>
</template>
