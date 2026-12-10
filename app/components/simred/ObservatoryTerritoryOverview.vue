<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";
import type { Municipality, TerritoryContext } from "~/types/observatory";
import type { InvestmentEnvelope, InvestmentMetrics } from "~/types/observatoryInvestment";
import { formatObservatoryCount, formatObservatoryShare, investmentCostShare, observatoryMoney } from "~/utils/observatoryMoney";

const props = defineProps<{
  scope: TerritoryContext;
  municipalities: readonly Municipality[];
  municipalityLink: (id: number) => RouteLocationRaw;
  projectsLink: RouteLocationRaw;
  budgetLink: RouteLocationRaw;
  populationLink: RouteLocationRaw;
  governmentLink: RouteLocationRaw;
}>();

const { data: projects, status: projectStatus, refresh: retryProjects } = useApi<InvestmentEnvelope<InvestmentMetrics>>(
  "/public/investment/dashboard",
  { query: { [props.scope.level + "_id"]: props.scope.id }, lazy: true, retry: 0 },
);
const { data: department, status: departmentStatus } = useApi<InvestmentEnvelope<InvestmentMetrics>>(
  "/public/investment/dashboard",
  { key: "simred-overview-department-dashboard", lazy: true, retry: 0 },
);
const share = computed(() => investmentCostShare(
  projects.value?.data.total_cost.known_amount_bob,
  department.value?.data.total_cost.known_amount_bob,
));
const { public: { apiBase } } = useRuntimeConfig();
const municipalityId = props.scope.level === "municipality" ? props.scope.id : null;
const { data: poas, status: poaStatus, refresh: retryPoas } = useAsyncData(
  "simred-summary-poa:" + (municipalityId ?? "ninguno"),
  async (_app, { signal }) => {
    if (municipalityId === null) return { total: null };
    const result = await $fetch<{ meta: { total: number } }>("/public/municipalities/" + municipalityId + "/poas", {
      baseURL: apiBase, headers: { Accept: "application/json" }, query: { per_page: 1 }, signal, retry: 0, timeout: 15000,
    });
    return { total: result.meta.total };
  }, { lazy: true },
);
</script>

<template>
  <section class="space-y-5" aria-label="Información publicada">
    <section class="border border-border-soft" aria-labelledby="simred-overview-projects">
      <div class="border-b border-border-soft bg-surface-soft px-4 py-3">
        <h2 id="simred-overview-projects" class="text-base font-bold">Proyectos e inversión pública</h2>
      </div>
      <div class="px-4 py-3">
        <p v-if="projectStatus === 'pending'" role="status" class="text-sm text-body">Cargando proyectos publicados…</p>
        <div v-else-if="projectStatus === 'error'" class="text-sm text-body">
          <p role="alert">No se pudo consultar el resumen de proyectos.</p>
          <button type="button" class="min-h-10 font-semibold underline" @click="retryProjects()">Reintentar resumen</button>
        </div>
        <template v-else-if="projects?.data">
          <p v-if="!projects.data.project_count" class="text-sm text-body">Este territorio todavía no tiene proyectos publicados.</p>
          <dl v-else class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-4 text-sm">
            <div><dt class="text-xs text-body">Proyectos publicados</dt><dd class="mt-1 font-bold tabular-nums">{{ formatObservatoryCount(projects.data.project_count) }}</dd></div>
            <div><dt class="text-xs text-body">Costo total informado</dt><dd class="mt-1 font-bold tabular-nums">{{ observatoryMoney(projects.data.total_cost.known_amount_bob) }}</dd></div>
            <div><dt class="text-xs text-body">Participación respecto a La Paz</dt><dd class="mt-1 font-bold tabular-nums">{{ departmentStatus === 'pending' ? 'Consultando…' : formatObservatoryShare(share) }}</dd></div>
          </dl>
        </template>
        <NuxtLink :to="projectsLink" class="mt-2 inline-flex min-h-10 items-center text-sm font-semibold underline underline-offset-3">Consultar la cartera de proyectos</NuxtLink>
      </div>
    </section>

    <section class="border-y border-border-soft py-3" aria-labelledby="simred-overview-docs">
      <h2 id="simred-overview-docs" class="text-base font-bold">Documentación municipal</h2>
      <p v-if="municipalityId === null" class="mt-1 text-sm text-body">Selecciona un municipio en Presupuesto municipal para consultar su POA.</p>
      <p v-else-if="poaStatus === 'pending'" role="status" class="mt-1 text-sm text-body">Consultando las gestiones publicadas…</p>
      <div v-else-if="poaStatus === 'error'" class="mt-1 text-sm text-body">
        <p role="alert">No se pudo consultar la disponibilidad del POA.</p>
        <button type="button" class="min-h-10 font-semibold underline" @click="retryPoas()">Reintentar consulta</button>
      </div>
      <p v-else class="mt-1 text-sm text-body">
        {{ poas?.total ? formatObservatoryCount(poas.total) + (poas.total === 1 ? ' gestión publicada' : ' gestiones publicadas') : 'Este municipio no tiene POA publicado en SIMRED.' }}
      </p>
      <NuxtLink :to="budgetLink" class="mt-1 inline-flex min-h-10 items-center text-sm font-semibold underline underline-offset-3">Abrir presupuesto y POA</NuxtLink>
      <NuxtLink v-if="municipalityId !== null" :to="governmentLink" class="ml-0 inline-flex min-h-10 items-center text-sm font-semibold underline underline-offset-3 sm:ml-5">Ver autoridades municipales</NuxtLink>
    </section>

    <details v-if="scope.level !== 'municipality' && municipalities.length" class="border-b border-border-soft pb-3">
      <summary class="cursor-pointer text-sm font-semibold">Municipios del territorio ({{ municipalities.length }})</summary>
      <ul class="mt-2 grid gap-x-4 sm:grid-cols-2">
        <li v-for="item in municipalities" :key="item.id">
          <NuxtLink :to="municipalityLink(item.id)" no-prefetch class="flex min-h-10 items-center text-sm underline underline-offset-3">{{ item.name }}</NuxtLink>
        </li>
      </ul>
    </details>
    <NuxtLink :to="populationLink" class="inline-flex min-h-10 items-center text-sm font-semibold underline underline-offset-3">Consultar población y vivienda</NuxtLink>
  </section>
</template>
