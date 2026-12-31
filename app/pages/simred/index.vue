<script setup lang="ts">
import type { SimredCatalog } from "~/types/simred";

definePageMeta({ layout: "observatorio", key: "sitd-departamento", scrollToTop: (to, from) => to.path !== from.path });

const { topic, link } = useSitdLink();
const { data, status, refresh } = await useObservatoryCatalog();
const catalog = computed<SimredCatalog>(() => data.value ?? { regions: [], provinces: [], municipalities: [] });
const { data: department, status: departmentStatus, refresh: reloadDepartment } = useSitdScope(computed(() => ({})), computed(() => "sitd:lp"));

const tabs = computed(() => ({ department: link("department"), region: link("region"), province: link("province"), municipality: link("municipality") }));

useSeoMeta({
  title: () => topic.value ? topic.value.label + " · SITD" : "SITD · Información territorial de La Paz",
  description: () => "Qué obras se hacen en cada región, provincia y municipio de La Paz, cuánto dinero se invierte y cómo avanzan.",
});
</script>

<template>
  <div class="simred min-w-0 bg-[#F1F2F2] text-[#1D2532] [--sitd-header:73px]">
    <SitdHero>El SITD reúne en un solo lugar la información territorial del departamento de La Paz.</SitdHero>
    <SitdLevels level="department" :links="tabs" />
    <SitdDepartment :topic="topic" :catalog="catalog" :catalog-status="status" :scope="department" :status="departmentStatus" :link="link" @retry="reloadDepartment()" @retry-catalog="refresh()" />
  </div>
</template>
