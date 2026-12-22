<script setup lang="ts">
defineProps<{ title: string; lede?: string }>();
</script>

<template>
  <section class="mt-12">
    <h2 class="border-l-[3px] border-brand-copper pl-3 text-[17px] font-semibold leading-snug text-heading">{{ title }}</h2>
    <p v-if="lede" class="mt-1.5 max-w-[46rem] pl-[15px] text-[13px] leading-relaxed text-[#5E636B]">{{ lede }}</p>
    <slot />
  </section>
</template>
