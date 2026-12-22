<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";

export interface SitdChoice {
  id: number;
  name: string;
  /** Texto a la derecha: «48 %» o «—». */
  detail: string;
  /** Color del semáforo (o gris). */
  color: string;
  to: RouteLocationRaw;
  active: boolean;
}
defineProps<{ title: string; items: readonly SitdChoice[] }>();
</script>

<template>
  <nav :aria-label="title">
    <p class="border-b-[1.5px] border-[#1D2532] pb-3 text-[13px] font-semibold uppercase tracking-[0.16em] text-[#8A6D2B]">{{ title }}</p>
    <ul class="flex gap-1 overflow-x-auto [scrollbar-width:none] xl:block xl:overflow-visible">
      <li v-for="item in items" :key="item.id" class="shrink-0">
        <NuxtLink
          :to="item.to"
          :aria-current="item.active ? 'page' : undefined"
          :class="[
            'flex items-center gap-3 px-3 py-3.5 text-[15px] xl:border-b xl:border-[#D5D7D9]',
            item.active ? 'bg-white font-semibold text-[#1D2532]' : 'text-[#1D2532] hover:bg-white/60',
          ]"
        >
          <span class="size-2.5 shrink-0 rounded-full" :style="{ background: item.color }" aria-hidden="true" />
          <span class="min-w-0 flex-1 whitespace-nowrap leading-snug xl:whitespace-normal">{{ item.name }}</span>
          <span class="whitespace-nowrap text-[13px] tabular-nums text-[#5E636B]" :class="item.active ? 'font-semibold text-[#1D2532]' : ''">{{ item.detail }}</span>
        </NuxtLink>
      </li>
    </ul>
  </nav>
</template>
