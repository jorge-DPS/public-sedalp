<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";

export interface SitdTopicTab {
  id: string;
  label: string;
  /** Sin enlace: el tema todavía no tiene datos aquí y queda en gris. */
  to?: RouteLocationRaw;
}

defineProps<{ topics: readonly SitdTopicTab[]; topic: string }>();
</script>

<template>
  <nav aria-label="Tema" class="flex gap-x-3 overflow-x-auto border-b border-[#D5D7D9] [scrollbar-width:none]">
    <template v-for="item in topics" :key="item.id">
      <NuxtLink
        v-if="item.to"
        :to="item.to"
        :aria-current="item.id === topic ? 'true' : undefined"
        :class="[
          '-mb-px shrink-0 border-b-2 pb-2.5 text-[13px]',
          item.id === topic ? 'border-[#3F7D58] font-semibold text-[#2F6B49]' : 'border-transparent text-[#1D2532] hover:border-[#B9BCBF]',
        ]"
      >{{ item.label }}</NuxtLink>
      <span v-else class="shrink-0 cursor-default pb-2.5 text-[13px] text-[#A9ACB0]" title="Todavía sin datos">{{ item.label }}</span>
    </template>
  </nav>
</template>
