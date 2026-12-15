<script setup lang="ts">
import type { SimredProject } from "~/composables/useSimredData";
import { mmBs } from "~/utils/simredFormat";

const props = withDefaults(defineProps<{
  projects: readonly SimredProject[];
  title?: string;
  /** Municipio actual: se excluye de «compartido con». */
  municipalityId?: number;
  limit?: number;
}>(), { title: "Semáforo de proyectos", limit: 25 });

const expanded = ref(false);
const shown = computed(() => expanded.value ? props.projects : props.projects.slice(0, props.limit));

function shared(project: SimredProject): string | undefined {
  const others = project.municipalities.filter((item) => item.id !== props.municipalityId);
  if (!props.municipalityId || !others.length) return undefined;
  return "compartido con " + others.map((item) => item.name).join(", ");
}

function place(project: SimredProject): string | undefined {
  if (props.municipalityId) return shared(project);
  const names = project.municipalities.map((item) => item.name);
  if (!names.length) return undefined;
  return names.length > 3 ? names.slice(0, 3).join(", ") + " y " + (names.length - 3) + " más" : names.join(", ");
}
</script>

<template>
  <SimredSection :title="title">
    <p v-if="!projects.length" class="mt-4 border-t border-brand-navy pt-4 text-[13px] text-body">No hay proyectos registrados.</p>
    <table v-else class="mt-4 w-full text-[13px]">
      <thead>
        <tr class="border-b border-brand-navy text-left text-[12px] text-[#5E636B]">
          <th scope="col" class="w-12 py-2 font-medium"><span class="sr-only">Semáforo</span></th>
          <th scope="col" class="py-2 pr-3 font-medium">Proyecto</th>
          <th scope="col" class="hidden w-40 py-2 pr-3 font-medium sm:table-cell">Estado</th>
          <th scope="col" class="w-16 py-2 text-right font-medium">MM Bs</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="project in shown" :key="project.id" class="border-b border-border-soft align-top">
          <td class="py-3"><SimredTrafficLight :light="project.light" :label="project.status" /></td>
          <td class="py-3 pr-3">
            <p class="text-heading">{{ project.name }}</p>
            <p class="mt-0.5 text-[12px] text-[#5E636B]">{{ [project.institution, project.sector, place(project)].filter(Boolean).join(" · ") }}</p>
            <p class="mt-0.5 text-[12px] text-[#5E636B] sm:hidden">{{ project.status }}</p>
          </td>
          <td class="hidden py-3 pr-3 text-[#3E444D] sm:table-cell">{{ project.status }}</td>
          <td class="py-3 text-right tabular-nums">{{ mmBs(project.cost) }}</td>
        </tr>
      </tbody>
    </table>
    <button
      v-if="projects.length > limit"
      type="button"
      class="mt-3 text-[13px] font-semibold text-[#6E5A2C] underline-offset-2 hover:underline"
      @click="expanded = !expanded"
    >
      {{ expanded ? "Mostrar menos" : "Mostrar los " + projects.length + " proyectos" }}
    </button>
  </SimredSection>
</template>
