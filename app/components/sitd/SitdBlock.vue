<script setup lang="ts">
/** Una sección de la página: línea, título, una frase y, a la derecha, sus controles. */
defineProps<{ title: string; lead?: string }>();
</script>

<template>
  <section class="mt-14 border-t-2 border-brand-navy pt-7 sm:mt-16">
    <div class="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
      <div class="min-w-0 grow basis-80">
        <h3 class="text-balance text-2xl font-semibold leading-tight sm:text-[28px]">{{ title }}</h3>
        <p v-if="lead" class="mt-2 max-w-[62ch] text-base leading-relaxed text-body">{{ lead }}</p>
      </div>
      <slot name="controls" />
    </div>
    <slot />
  </section>
</template>
