<script setup lang="ts">
import { ArrowDown, ArrowRight } from "@lucide/vue";
import { heroContent } from "~/config/home";
</script>

<template>
  <section class="relative isolate overflow-hidden bg-brand-navy text-white" aria-labelledby="hero-title">
    <AppContainer class="relative z-10">
      <div class="max-w-2xl border-t border-brand-copper/50 pt-7 pb-8 sm:pt-10 sm:pb-11 lg:w-[52%] lg:border-t-0 lg:py-20 lg:pr-8 xl:py-24">
        <div class="mb-6 hidden h-0.5 w-14 bg-brand-copper lg:block" aria-hidden="true" />
        <h1
          id="hero-title"
          class="text-balance text-[clamp(2.2rem,4.7vw,4.2rem)] font-semibold leading-[1.055] tracking-[-0.055em] text-brand-cream"
        >
          {{ heroContent.title }}
        </h1>

        <p class="mt-5 max-w-[49ch] text-sm leading-7 text-white/80 sm:text-base sm:leading-8">
          {{ heroContent.description }}
        </p>

        <div class="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
          <BaseButton to="/simred">
            Explorar SIMRED
            <ArrowRight :size="18" :stroke-width="1.75" aria-hidden="true" />
          </BaseButton>
          <NuxtLink :to="heroContent.buttonTo" class="inline-flex min-h-12 items-center gap-2 rounded-button text-sm font-semibold text-white underline decoration-brand-copper underline-offset-5 hover:text-brand-cream">
            {{ heroContent.buttonLabel }}
            <ArrowDown :size="16" :stroke-width="1.75" aria-hidden="true" />
          </NuxtLink>
        </div>
      </div>
    </AppContainer>

    <div class="relative aspect-[4/3] overflow-hidden bg-brand-navy sm:aspect-[16/9] lg:absolute lg:inset-y-0 lg:right-0 lg:left-[49%] lg:aspect-auto">
      <NuxtImg
        :src="heroContent.image"
        :alt="heroContent.imageAlt"
        width="1920"
        height="1080"
        sizes="100vw lg:55vw"
        quality="85"
        format="webp"
        :preload="{ fetchPriority: 'high' }"
        class="h-full w-full object-cover object-[78%_center]"
      />
      <div class="pointer-events-none absolute inset-y-0 left-0 hidden w-2/5 bg-linear-to-r from-brand-navy to-transparent lg:block" aria-hidden="true" />
    </div>
  </section>
</template>
