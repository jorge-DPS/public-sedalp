<script setup lang="ts">
import type { SitdProject } from "~/composables/useSitdData";
import { colorOf, statusWord } from "~/utils/sitdStats";
import { count, mmBs } from "~/utils/simredFormat";

const props = defineProps<{ title: string; projects: readonly SitdProject[] }>();
const all = ref(false);
const LIMIT = 10;
const shown = computed(() => all.value ? props.projects : props.projects.slice(0, LIMIT));
</script>

<template>
  <SitdSection :title="title">
    <table class="mt-5 w-full border-collapse border-t-[1.5px] border-[#1D2532] text-[15px]">
      <thead>
        <tr class="border-b border-[#D5D7D9] text-left text-[13px] text-[#5E636B]">
          <th scope="col" class="py-3 font-normal">Obra</th>
          <th scope="col" class="w-[30%] py-3 font-normal">Cómo va</th>
          <th scope="col" class="w-[18%] py-3 text-right font-normal">Millones de Bs</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="project in shown" :key="project.id" class="border-b border-[#D5D7D9]">
          <th scope="row" class="py-3.5 pr-4 text-left font-normal leading-snug text-[#1D2532]">{{ project.name }}</th>
          <td class="py-3.5 pr-3">
            <span class="flex items-center gap-2.5 text-[#1D2532]">
              <span class="size-2.5 shrink-0 rounded-full" :style="{ background: colorOf(project.light) }" aria-hidden="true" />{{ statusWord(project) }}
            </span>
          </td>
          <td class="py-3.5 text-right font-semibold tabular-nums text-[#1D2532]">{{ mmBs(project.cost) }}</td>
        </tr>
      </tbody>
    </table>
    <button v-if="projects.length > LIMIT" type="button" class="mt-3 min-h-10 text-[14px] font-semibold text-[#1D2532] underline underline-offset-4" :aria-expanded="all" @click="all = !all">
      {{ all ? "Ver menos" : "Ver las " + count(projects.length) + " obras" }}
    </button>
  </SitdSection>
</template>
