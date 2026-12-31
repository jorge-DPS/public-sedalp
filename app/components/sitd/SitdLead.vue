<script setup lang="ts">
/** Idea principal de una temática: texto a la izquierda y dos cifras en un recuadro azul. */
defineProps<{ title: string; figures: { value: string; label: string }[] }>();
</script>

<template>
  <section class="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:gap-12">
    <div class="border-t-4 border-brand-navy pt-5">
      <h3 class="text-balance text-2xl font-semibold leading-snug sm:text-[28px]">{{ title }}</h3>
      <div class="mt-4 max-w-[60ch] text-[17px] leading-relaxed text-body"><slot /></div>
    </div>
    <dl class="grid grid-cols-2 content-center gap-6 rounded-md bg-brand-navy p-6 text-white sm:gap-10 sm:p-8">
      <div v-for="item in figures" :key="item.label" class="flex flex-col-reverse justify-end gap-2.5">
        <dt class="leading-snug text-simred-sky">{{ item.label }}</dt>
        <dd class="text-4xl font-semibold leading-none tabular-nums text-simred-sand sm:text-[52px]">{{ item.value }}</dd>
      </div>
    </dl>
  </section>
</template>
