<script setup lang="ts">
import type { SitdProject } from "~/composables/useSitdData";
import { lightColor } from "~/utils/sitdStats";
import { count, mmBs } from "~/utils/simredFormat";

const props = defineProps<{ title: string; projects: readonly SitdProject[]; place: (project: SitdProject) => string; scope: string }>();
const all = ref(false);
const shown = computed(() => all.value ? props.projects : props.projects.slice(0, 5));
</script>

<template>
  <SitdSection :title="title">
    <ol class="mt-4 border-t border-brand-navy">
      <li v-for="(project, index) in shown" :key="project.id" class="grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-baseline gap-x-3 border-b border-border-soft py-3 sm:grid-cols-[1.75rem_minmax(0,1fr)_12rem_5rem]">
        <span class="text-[12.5px] tabular-nums text-[#5E636B]">{{ index + 1 }}</span>
        <span class="min-w-0">
          <b class="block text-[14px] font-semibold text-heading">{{ project.name }}</b>
          <span class="text-[12.5px] text-[#5E636B]">{{ project.institution }} · {{ place(project) }}</span>
        </span>
        <span class="hidden items-center gap-1.5 text-[12.5px] text-[#3E444D] sm:flex">
          <span class="size-2 shrink-0 rounded-full" :style="{ background: project.light ? lightColor[project.light] : '#A9A9A2' }" aria-hidden="true" />{{ project.status }}
        </span>
        <span class="text-right text-[14px] font-semibold tabular-nums text-heading">{{ mmBs(project.cost) }}</span>
      </li>
    </ol>
    <p class="mt-3 text-[12.5px] text-[#5E636B]">
      MM Bs.
      <button v-if="projects.length > 5" type="button" class="font-semibold text-[#6E5A2C] underline-offset-4 hover:underline" :aria-expanded="all" @click="all = !all">
        {{ all ? "Ver solo los 5 primeros" : "Ver los " + count(projects.length) + " proyectos " + scope }}
      </button>
    </p>
  </SitdSection>
</template>
