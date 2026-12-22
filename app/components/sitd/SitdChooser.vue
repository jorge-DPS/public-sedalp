<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";

export interface SitdChoice {
  id: number;
  name: string;
  detail: string;
  color: string;
  to: RouteLocationRaw;
  active: boolean;
}
defineProps<{ title: string; items: readonly SitdChoice[]; hint?: string }>();
</script>

<template>
  <nav :aria-label="title">
    <p class="border-b border-brand-navy pb-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#6E5A2C]">
      {{ title }}
    </p>
    <ul class="flex gap-1 overflow-x-auto pb-1 xl:block xl:overflow-visible xl:pb-0">
      <li v-for="item in items" :key="item.id" class="shrink-0">
        <NuxtLink
          :to="item.to"
          :aria-current="item.active ? 'page' : undefined"
          :class="['flex items-center gap-3 border-b border-border-soft py-2.5 pl-3 pr-2 hover:bg-white/70 max-xl:border-b-0 max-xl:pr-4', item.active ? 'border-l-[3px] bg-white' : 'border-l-[3px] border-l-transparent']"
          :style="item.active ? { borderLeftColor: item.color } : undefined"
        >
          <span class="size-8 shrink-0 rounded-full border-[2.5px]" :style="{ borderColor: item.color }" aria-hidden="true" />
          <span class="min-w-0">
            <b class="block text-[13.5px] font-semibold leading-tight text-heading">{{ item.name }}</b>
            <span class="text-[12px] text-[#5E636B]">{{ item.detail }}</span>
          </span>
        </NuxtLink>
      </li>
    </ul>
    <p v-if="hint" class="mt-3 hidden text-[12.5px] text-[#5E636B] xl:block">{{ hint }}</p>
  </nav>
</template>
