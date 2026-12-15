<script setup lang="ts">
import { simredTopics, topicStatusColor, topicStatusLabel } from "~/data/simredTopics";
import type { SimredCatalog, SimredContext, SimredLink } from "~/types/simred";
import { count, mmBs, ratio, regionShortName } from "~/utils/simredFormat";

const props = defineProps<{ catalog: SimredCatalog; context: SimredContext; link: SimredLink }>();
const emit = defineEmits<{ select: [id: number] }>();

const api = useSimredApi();
const { data, status, refresh } = useAsyncData("simred-portada", async (_app, { signal }) => {
  const [scope, regions] = await Promise.all([api.scope({}, signal), api.territories("regions", {}, signal)]);
  return { scope, regions };
}, { deep: false, lazy: true });

const rows = computed(() => {
  const values = new Map((data.value?.regions ?? []).map((row) => [row.id, row]));
  return props.catalog.regions.map((region) => ({
    id: region.id,
    name: regionShortName(region.name),
    color: region.color ?? "#777C83",
    municipalities: props.catalog.municipalities.filter((item) => item.region_id === region.id).length,
    projects: values.get(region.id)?.count,
    cost: values.get(region.id)?.cost ?? 0,
  })).sort((a, b) => a.name.localeCompare(b.name, "es-BO"));
});
const max = computed(() => Math.max(1, ...rows.value.map((row) => row.cost)));
const institutions = computed(() => data.value?.scope.institutions ?? []);
const topicsShown = simredTopics.filter((topic) => topic.id !== "resumen");
const stats = computed(() => [
  { value: props.catalog.regions.length, text: "regiones de planificación, de municipios completos" },
  { value: props.catalog.provinces.length, text: "provincias, como referencia administrativa" },
  { value: props.catalog.municipalities.length, text: "municipios, la unidad mínima de la información" },
]);
</script>

<template>
  <div>
    <section class="border-b border-border-soft">
      <div class="content-container grid gap-6 py-9 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-14">
        <div>
          <p class="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#6E5A2C]">SIMRED · Sistema de Información Municipal y Regional</p>
          <h1 class="mt-3 text-[28px] font-semibold leading-[1.15] tracking-[-0.02em] text-heading sm:text-[34px]">La información del territorio de La Paz, en un solo lugar, para planificar juntos el desarrollo regional</h1>
        </div>
        <p class="max-w-[30rem] text-[15px] leading-relaxed text-[#525862]">
          SIMRED reúne los límites, la inversión pública y los datos de cada municipio, provincia y región del departamento. Elija una región en el mapa para ver qué se está haciendo allí y qué falta.
        </p>
      </div>
    </section>

    <section class="border-b border-border-soft">
      <div class="grid lg:grid-cols-[52%_48%]">
        <div class="flex flex-col border-border-soft lg:border-r">
          <ul class="grid grid-cols-3 border-b border-border-soft px-5 py-5 sm:px-8 xl:px-10">
            <li v-for="(item, index) in stats" :key="index" :class="['pr-3 sm:pr-6', index > 0 ? 'border-l border-[#CFCCC0] pl-3 sm:pl-6' : '']">
              <p class="text-[34px] font-semibold leading-none tracking-[-0.02em] text-[#6E5A2C] sm:text-[42px]">{{ item.value }}</p>
              <p class="mt-2 text-[12.5px] leading-snug text-[#525862]">{{ item.text }}</p>
            </li>
          </ul>
          <div class="relative h-[52vh] min-h-[340px] bg-[#E9EAEA] lg:h-[640px]">
            <ClientOnly>
              <SimredTerritoryMap :context="context" :catalog="catalog" :topic="simredTopics[0]" @select="emit('select', $event)" />
            </ClientOnly>
          </div>
        </div>

        <div class="px-5 py-6 sm:px-8 xl:px-10">
          <h2 class="bg-[#2F5E45] px-5 py-3.5 text-[16px] font-semibold text-white">Regiones de La Paz</h2>
          <p class="mt-4 text-[13px] leading-relaxed text-[#525862]">Cartera de inversión pública GADLP y ABC por región, en millones de bolivianos (MM Bs). Un proyecto que cruza dos regiones cuenta en ambas.</p>
          <p v-if="status === 'error'" class="mt-4 text-[13px] text-body" role="alert">No se pudo consultar la cartera. <button type="button" class="font-semibold underline" @click="refresh()">Reintentar</button></p>
          <ul class="mt-4 border-t border-brand-navy">
            <li v-for="row in rows" :key="row.id">
              <NuxtLink :to="link('region', row.id, 'resumen')" class="grid border-b border-border-soft grid-cols-[2.25rem_minmax(0,1fr)_auto_1rem] items-center gap-3 py-3 hover:bg-white/60 sm:grid-cols-[2.25rem_minmax(0,1fr)_9rem_4.5rem_1rem]">
                <span class="flex size-9 items-center justify-center rounded-full border-2" :style="{ borderColor: row.color, color: row.color }" aria-hidden="true">
                  <svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m3 18 6-9 4 6 3-4 5 7z" /></svg>
                </span>
                <span class="min-w-0">
                  <b class="block text-[14px] font-semibold text-heading">{{ row.name }}</b>
                  <span class="text-[12.5px] text-[#5E636B]">{{ count(row.municipalities) }} municipios<template v-if="row.projects !== undefined"> · {{ count(row.projects) }} proyectos</template></span>
                </span>
                <span class="hidden h-1.5 bg-[#E6E3D8] sm:block"><span class="block h-full" :style="{ width: ratio(row.cost, max) * 100 + '%', background: row.color }" /></span>
                <span class="text-right text-[13px] tabular-nums text-heading">{{ data ? mmBs(row.cost) : "…" }}</span>
                <span class="text-[#6E5A2C]" aria-hidden="true">→</span>
              </NuxtLink>
            </li>
          </ul>
          <NuxtLink :to="link('department', null, 'resumen')" class="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3 border-b border-brand-navy py-4 hover:bg-white/60">
            <span>
              <b class="block text-[14px] font-semibold text-heading">Departamento de La Paz</b>
              <span v-if="data" class="text-[12.5px] text-[#5E636B]">MM Bs en {{ count(data.scope.aggregate.count) }} proyectos cargados ({{ institutions.map((item) => item.code + " " + count(item.count)).join(" · ") }})</span>
            </span>
            <span class="text-[17px] font-semibold tabular-nums text-heading">{{ data ? mmBs(data.scope.aggregate.cost) : "…" }}</span>
          </NuxtLink>
          <p class="mt-3 text-[12.5px] text-[#5E636B]">Íconos de región: espacio reservado para los animales representativos que está diseñando la institución.</p>
          <NuxtLink :to="link('department', null, 'resumen')" class="mt-5 inline-block text-[14px] font-semibold text-[#6E5A2C] underline-offset-4 hover:underline">Ver el panorama del departamento →</NuxtLink>
        </div>
      </div>
    </section>

    <section class="content-container py-9">
      <h2 class="text-[17px] font-semibold text-heading">Qué información encontrará</h2>
      <p class="mt-1 text-[13px] text-[#525862]">
        Diez temáticas por territorio. El punto indica si ya hay datos
        <span class="whitespace-nowrap"><span class="inline-block size-2 rounded-full" :style="{ background: topicStatusColor.completo }" /> completos, </span>
        <span class="whitespace-nowrap"><span class="inline-block size-2 rounded-full" :style="{ background: topicStatusColor.parcial }" /> parciales </span> o
        <span class="whitespace-nowrap"><span class="inline-block size-2 rounded-full" :style="{ background: topicStatusColor.pendiente }" /> todavía no.</span>
      </p>
      <ul class="mt-4 grid border-t border-brand-navy sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <li v-for="item in topicsShown" :key="item.id">
          <NuxtLink :to="link('department', null, item.id)" class="flex h-full gap-3 border-b border-border-soft py-4 pr-4 hover:bg-white/60">
            <svg class="mt-0.5 size-6 shrink-0 text-[#886F38]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="item.icon" /></svg>
            <span>
              <b class="block text-[14px] font-semibold text-heading">{{ item.label }}</b>
              <span class="text-[12.5px] text-[#5E636B]">
                <span class="mr-1 inline-block size-2 rounded-full" :style="{ background: topicStatusColor[item.status] }" :title="topicStatusLabel[item.status]" />{{ item.description }}
              </span>
            </span>
          </NuxtLink>
        </li>
      </ul>
      <p class="mt-6 flex flex-wrap gap-x-7 gap-y-2 text-[12.5px] text-[#5E636B]">
        <b class="text-heading">Fuentes</b>
        <span>GADLP · POA 2027</span>
        <span>ABC · Agenda de proyectos, mayo 2026</span>
        <span>SEDALP · límites territoriales</span>
        <span>INE · Censo 2024 (por incorporar)</span>
      </p>
    </section>
  </div>
</template>
