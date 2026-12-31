<script setup lang="ts">
defineProps<{ title: string; lede?: string }>();
</script>

<template>
  <section class="mt-14">
    <h3 class="text-[19px] font-semibold leading-snug text-[#1D2532]">{{ title }}</h3>
    <p v-if="lede" class="mt-1.5 max-w-[60ch] text-[14.5px] leading-relaxed text-[#5E636B]">{{ lede }}</p>
    <slot />
  </section>
</template>
