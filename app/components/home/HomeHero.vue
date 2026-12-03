<script setup lang="ts">
import { ArrowRight } from "@lucide/vue";
import { heroContent } from "~/config/home";
</script>

<template>
  <section class="border-b border-border-soft bg-white" aria-labelledby="hero-title">
    <AppContainer class="grid items-center gap-6 pt-7 pb-6 sm:gap-8 sm:py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-12 lg:py-12">
      <div>
        <h1
          id="hero-title"
          class="max-w-[18ch] text-[clamp(1.95rem,3.5vw,3.35rem)] font-semibold leading-[1.13] tracking-[-0.035em] text-brand-navy"
        >
          {{ heroContent.title.replace('La Paz', 'La\u00a0Paz') }}
        </h1>

        <p class="mt-4 max-w-[54ch] text-sm leading-6 text-body sm:text-base sm:leading-7">
          {{ heroContent.description }}
        </p>

        <div class="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 sm:mt-6 sm:gap-x-6">
          <BaseButton to="/simred">
            Explorar SIMRED
            <ArrowRight :size="17" :stroke-width="1.75" aria-hidden="true" />
          </BaseButton>
          <NuxtLink
            to="/asistencia-tecnica"
            class="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-heading underline decoration-brand-copper-dark underline-offset-5 hover:decoration-2"
          >
            Asistencia técnica
          </NuxtLink>
        </div>
      </div>

      <NuxtImg
        :src="heroContent.image"
        :alt="heroContent.imageAlt"
        width="1920"
        height="1080"
        sizes="100vw lg:50vw"
        quality="85"
        format="webp"
        :preload="{ fetchPriority: 'high' }"
        class="aspect-[2.2/1] w-full object-cover object-[68%_43%] sm:aspect-[2.5/1] lg:aspect-[1.55/1] lg:object-[70%_center]"
      />
    </AppContainer>
  </section>
</template>
