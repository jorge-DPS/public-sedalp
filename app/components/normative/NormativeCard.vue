<script setup lang="ts">
import { ArrowUpRight, FileText } from "@lucide/vue";
import type { NormativeDocument } from "~/types/normative";

defineProps<{ document: NormativeDocument }>();
</script>

<template>
  <article class="flex h-full flex-col rounded-card border border-border-soft bg-white p-5">
    <p class="flex items-center gap-2 text-xs font-medium text-muted">
      <FileText :size="17" :stroke-width="1.75" class="shrink-0 text-brand-copper-dark" aria-hidden="true" />
      {{ document.type }}<template v-if="document.year"> · {{ document.year }}</template>
    </p>
    <h3 class="mt-3 text-base font-semibold leading-snug">{{ document.title }}</h3>
    <p v-if="document.description" class="mt-2 mb-4 text-sm leading-6 text-body">{{ document.description }}</p>
    <a
      :href="document.file"
      target="_blank"
      rel="noopener noreferrer"
      class="mt-auto inline-flex min-h-11 w-fit items-center gap-2 rounded-button text-sm font-semibold text-brand-navy underline-offset-4 hover:underline"
      :aria-label="'Consultar ' + document.title + ' (PDF, abre en otra pestaña)'"
    >
      Consultar PDF
      <ArrowUpRight :size="15" :stroke-width="1.75" aria-hidden="true" />
    </a>
  </article>
</template>
