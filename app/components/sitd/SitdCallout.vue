<script setup lang="ts">
defineProps<{ title: string; paragraphs: readonly string[]; figures: readonly { value: string; label: string }[] }>();
</script>

<template>
  <aside class="mt-14 grid border-t-[3px] border-brand-copper sm:grid-cols-[minmax(0,1fr)_16rem]">
    <div class="py-5 pr-6">
      <h2 class="text-[15px] font-semibold text-brand-copper-dark">{{ title }}</h2>
      <p v-for="text in paragraphs" :key="text" class="mt-2.5 text-[14px] leading-relaxed text-[#3E444D]">{{ text }}</p>
    </div>
    <dl class="bg-brand-navy px-6 py-5 text-white">
      <div v-for="figure in figures" :key="figure.label" class="py-2">
        <dt class="sr-only">{{ figure.label }}</dt>
        <dd class="text-[32px] font-semibold leading-none tabular-nums text-[#E3CC93]">{{ figure.value }}</dd>
        <dd class="mt-1.5 text-[13px] text-white/85">{{ figure.label }}</dd>
      </div>
    </dl>
  </aside>
</template>
