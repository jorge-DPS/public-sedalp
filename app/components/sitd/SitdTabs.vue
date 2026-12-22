<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import type { SimredLevel } from "~/composables/useSimredData";

export interface SitdTopicTab {
  id: string;
  label: string;
  /** Sin enlace: el tema todavía no tiene datos aquí y queda en gris. */
  to?: RouteLocationRaw;
}

defineProps<{ level: SimredLevel; links: Record<SimredLevel, RouteLocationRaw>; topics: readonly SitdTopicTab[]; topic: string }>();

const tabs: { level: SimredLevel; label: string }[] = [
  { level: "department", label: "Departamental" },
  { level: "region", label: "Regiones" },
  { level: "province", label: "Provincias" },
  { level: "municipality", label: "Municipios" },
];
</script>

<template>
  <div>
    <nav aria-label="Nivel territorial" class="flex gap-8 overflow-x-auto [scrollbar-width:none]">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.level"
        :to="links[tab.level]"
        :aria-current="tab.level === level ? 'page' : undefined"
        :class="[
          'shrink-0 border-b-2 pb-3 pt-1 text-[17px]',
          tab.level === level ? 'border-[#A98A3F] font-semibold text-[#1D2532]' : 'border-transparent text-[#5E636B] hover:text-[#1D2532]',
        ]"
      >{{ tab.label }}</NuxtLink>
    </nav>
    <nav aria-label="Tema" class="mt-4 flex gap-x-3 overflow-x-auto border-b border-[#D5D7D9] [scrollbar-width:none]">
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
  </div>
</template>
