<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import type { SimredLevel } from "~/composables/useSimredData";

defineProps<{ level: SimredLevel; links: Record<SimredLevel, RouteLocationRaw> }>();

const tabs: { level: SimredLevel; label: string }[] = [
  { level: "department", label: "Departamental" },
  { level: "region", label: "Regiones" },
  { level: "province", label: "Provincias" },
  { level: "municipality", label: "Municipios" },
];
</script>

<template>
  <nav aria-label="Nivel territorial" class="sticky top-[var(--sitd-header)] z-30 border-b border-border-soft bg-white">
    <AppContainer class="flex justify-between gap-3 sm:justify-start sm:gap-10">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.level"
        :to="links[tab.level]"
        :aria-current="tab.level === level ? 'page' : undefined"
        :class="[
          '-mb-px flex min-h-13 items-center border-b-[3px] pt-[3px] text-[13px] transition-colors sm:text-[17px]',
          tab.level === level ? 'border-brand-copper font-semibold text-brand-navy' : 'border-transparent text-body hover:text-brand-navy',
        ]"
      >{{ tab.label }}</NuxtLink>
    </AppContainer>
  </nav>
</template>
