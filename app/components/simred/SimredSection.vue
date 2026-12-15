<script setup lang="ts">
defineProps<{ title: string; lede?: string }>();
</script>

<template>
  <section class="mt-10">
    <h2 class="text-[16px] font-semibold text-heading">{{ title }}</h2>
    <p v-if="lede" class="mt-1 max-w-[46rem] text-[13px] leading-relaxed text-[#5E636B]">{{ lede }}</p>
    <slot />
  </section>
</template>
