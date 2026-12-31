<script setup lang="ts">
import heroImage from "~/assets/images/simred/sitd-hero-regiones.webp";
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
      class="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover object-[70%_45%] max-xl:hidden xl:w-[40%]"
    >
    <div class="absolute inset-0 -z-10 bg-gradient-to-r from-[#1D2532] to-[#1D2532]/0 from-74% via-[#1D2532]/80 via-82% max-md:bg-gradient-to-b max-md:from-[#1D2532]/95 max-md:via-[#1D2532]/85 max-md:to-[#1D2532]/70" aria-hidden="true" />
    <div class="content-container py-9">
      <p class="mb-2.5 text-sm font-medium text-simred-sand">Gobierno Autónomo Departamental de La Paz · SEDALP</p>
      <h1 id="sitd-title" class="text-[26px] font-semibold leading-[1.15] tracking-[-0.01em] text-white sm:text-[36px]">
        Sistema de Información Territorial Departamental <span class="whitespace-nowrap text-[#D9B864]">· SITD</span>
      </h1>
      <p class="mt-3 text-[15px] leading-relaxed text-white/80 sm:text-[17px]">
        <slot />
      </p>
    </div>
  </section>
</template>
