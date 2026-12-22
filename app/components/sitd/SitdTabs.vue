<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import type { SimredLevel } from "~/composables/useSimredData";

const props = defineProps<{ level: SimredLevel; links: Record<SimredLevel, RouteLocationRaw> }>();

const tabs: { level: SimredLevel; label: string }[] = [
  { level: "department", label: "Departamental" },
  { level: "region", label: "Regiones" },
  { level: "province", label: "Provincias" },
  { level: "municipality", label: "Municipios" },
];

/** Temáticas que se activan cuando lleguen sus datos (Censo 2024 del INE y otras fuentes). */
const pending = ["Población", "Educación", "Salud", "Servicios básicos", "Medio ambiente", "Economía", "Turismo y cultura"];
const current = computed(() => props.level);
</script>

<template>
  <div>
    <nav aria-label="Escala territorial" class="flex gap-1 overflow-x-auto border-b border-border-soft [scrollbar-width:none]">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.level"
        :to="links[tab.level]"
        :aria-current="tab.level === current ? 'page' : undefined"
        :class="[
          '-mb-px flex shrink-0 items-center gap-2 border-b-[3px] px-3 py-3 text-[14.5px] first:pl-0',
          tab.level === current ? 'border-brand-copper font-semibold text-heading' : 'border-transparent text-[#5E636B] hover:text-heading',
        ]"
      >{{ tab.label }}
      </NuxtLink>
    </nav>
    <div class="mt-4 flex items-center gap-2 overflow-x-auto [scrollbar-width:none]">
      <span class="shrink-0 pr-1 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#6E5A2C]">Temática</span>
      <span class="shrink-0 rounded-full bg-brand-navy px-3.5 py-1.5 text-[13px] font-semibold text-white" aria-current="true">Proyectos e inversión</span>
      <span v-for="label in pending" :key="label" class="shrink-0 px-2 py-1.5 text-[13px] text-[#8A8D92]" aria-disabled="true">{{ label }}</span>
    </div>
    <p class="mt-1 text-[12px] text-[#5E636B]">Las temáticas en gris se activan cuando se carguen sus datos (Censo 2024 del INE y otras fuentes).</p>
  </div>
</template>
