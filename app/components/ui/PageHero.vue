<script setup lang="ts">
interface Props {
  eyebrow: string;
  title: string;
  description: string;
  accent?: string;
}

defineProps<Props>();
</script>

<template>
  <section class="border-b border-border-soft bg-brand-cream py-10 sm:py-14 lg:py-16">
    <AppContainer>
      <p class="section-kicker">{{ eyebrow }}</p>
      <h1 class="mt-3 max-w-4xl text-balance text-4xl leading-[1.08] font-semibold tracking-[-0.055em] sm:text-5xl lg:text-6xl">
        {{ title }}
      </h1>
      <p v-if="accent" class="mt-4 text-base font-semibold text-brand-navy sm:text-lg">{{ accent }}</p>
      <p class="mt-4 max-w-[66ch] text-base leading-7 text-body sm:text-lg sm:leading-8">{{ description }}</p>
    </AppContainer>
  </section>
</template>
