<script setup lang="ts">
import heroImage from "~/assets/images/simred/sitd-hero-regiones.webp";

defineProps<{ regions: number; provinces: number; municipalities: number }>();
</script>

<template>
  <section class="relative isolate overflow-hidden bg-brand-navy text-white" aria-labelledby="sitd-title">
    <img
      :src="heroImage"
      alt=""
      aria-hidden="true"
      width="2880"
      height="1100"
      fetchpriority="high"
      class="absolute inset-0 -z-20 h-full w-full object-cover object-[78%_70%] opacity-90"
    >
    <div class="absolute inset-0 -z-10 bg-gradient-to-r from-[#111722]/95 via-[#111722]/70 to-[#111722]/5 max-md:bg-gradient-to-b max-md:via-[#111722]/80 max-md:to-[#111722]/60" aria-hidden="true" />
    <div class="mx-auto w-full max-w-[1920px] px-4 pb-14 sm:px-6 lg:px-8 pt-16 sm:pb-16 sm:pt-24 lg:pb-20 lg:pt-28">
      <p class="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[#D9BE7E]">Gobierno Autónomo Departamental de La Paz · SEDALP</p>
      <h1 id="sitd-title" class="mt-3 max-w-[44rem] text-[30px] font-semibold text-white leading-[1.12] tracking-[-0.015em] sm:text-[40px] lg:text-[46px]">
        Sistema de Información Territorial Departamental <span class="whitespace-nowrap text-[#E3CC93]">· SITD</span>
      </h1>
      <p class="mt-4 max-w-[38rem] text-[15.5px] leading-relaxed text-white/85 sm:text-[17px]">
        La información de cada región, provincia y municipio de La Paz en un solo lugar: qué se invierte, dónde y cuánto avanza.
      </p>
      <dl class="mt-9 flex flex-wrap gap-y-4">
        <div v-for="(item, index) in [{ value: regions, label: 'regiones' }, { value: provinces, label: 'provincias' }, { value: municipalities, label: 'municipios' }]" :key="item.label" :class="['pr-6 sm:pr-12', index > 0 ? 'border-l border-white/25 pl-6 sm:pl-12' : '']">
          <dt class="sr-only">{{ item.label }}</dt>
          <dd class="text-[40px] font-semibold leading-none tabular-nums sm:text-[52px]">{{ item.value }}</dd>
          <dd class="mt-2 text-[14px] text-white/80">{{ item.label }}</dd>
        </div>
      </dl>
    </div>
  </section>
</template>
