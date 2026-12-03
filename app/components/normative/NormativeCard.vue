<script setup lang="ts">
import { ArrowUpRight } from "@lucide/vue";
import type { NormativeDocument } from "~/types/normative";

defineProps<{ document: NormativeDocument }>();
</script>

<template>
  <article class="grid items-start gap-x-5 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:py-4">
    <div class="min-w-0">
      <p class="text-xs font-medium text-muted">
        {{ document.type }}<template v-if="document.year"> · {{ document.year }}</template>
      </p>
      <h3 class="mt-1 text-sm font-semibold leading-snug sm:text-base">{{ document.title }}</h3>
      <p v-if="document.description" class="mt-1 text-sm leading-6 text-body">{{ document.description }}</p>
    </div>
    <a
      :href="document.file"
      target="_blank"
      rel="noopener noreferrer"
      class="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-heading underline-offset-4 hover:underline"
      :aria-label="'Abrir PDF: ' + document.title + ' (abre en otra pestaña)'"
    >
      Abrir PDF
      <ArrowUpRight :size="15" :stroke-width="1.75" aria-hidden="true" />
    </a>
  </article>
</template>
