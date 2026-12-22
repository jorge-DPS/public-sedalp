<script setup lang="ts">
import heroImage from "~/assets/images/simred/sitd-hero-regiones.webp";

defineProps<{ regions: number; provinces: number; municipalities: number }>();
</script>

<template>
  <section class="relative isolate overflow-hidden bg-[#1D2532] text-white" aria-labelledby="sitd-title">
    <img
      :src="heroImage"
      alt=""
      aria-hidden="true"
      width="2880"
      height="1100"
      fetchpriority="high"
      class="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover object-[80%_60%] md:w-[62%]"
    >
    <div class="absolute inset-0 -z-10 bg-gradient-to-r from-[#1D2532] from-40% via-[#1D2532]/75 via-60% to-[#1D2532]/0 max-md:bg-gradient-to-b max-md:from-[#1D2532]/95 max-md:via-[#1D2532]/85 max-md:to-[#1D2532]/70" aria-hidden="true" />
    <div class="mx-auto w-full max-w-[1920px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
      <h1 id="sitd-title" class="text-[26px] font-semibold leading-[1.15] tracking-[-0.01em] text-white sm:text-[36px]">
        Sistema de Información Territorial Departamental <span class="whitespace-nowrap text-[#D9B864]">· SITD</span>
      </h1>
      <p class="mt-3 max-w-[40rem] text-[15px] leading-relaxed text-white/80 sm:text-[17px]">
        Qué obras se hacen en cada región, provincia y municipio de La Paz, cuánto dinero se invierte y cómo avanzan.
      </p>
      <dl class="mt-6 flex gap-10">
        <div v-for="item in [{ value: regions, label: 'regiones' }, { value: provinces, label: 'provincias' }, { value: municipalities, label: 'municipios' }]" :key="item.label">
          <dt class="sr-only">{{ item.label }}</dt>
          <dd class="text-[34px] font-semibold leading-none tabular-nums sm:text-[38px]">{{ item.value }}</dd>
          <dd class="mt-2 text-[15px] text-white/75">{{ item.label }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
