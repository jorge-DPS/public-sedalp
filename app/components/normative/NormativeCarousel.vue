<script setup lang="ts">
import type { NormativeDocument } from "~/types/normative";

const props = defineProps<{ documents: NormativeDocument[] }>();

const selectedType = ref("Todos");
const filters = ["Todos", "Ley", "Normativa", "Guía", "Documento técnico"];
const filteredDocuments = computed(() =>
  selectedType.value === "Todos"
    ? props.documents
    : props.documents.filter((document) => document.type === selectedType.value)
);
</script>

<template>
  <div>
    <div class="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar documentos por tipo">
      <button
        v-for="filter in filters"
        :key="filter"
        type="button"
        :aria-pressed="selectedType === filter"
        class="min-h-11 rounded-button border px-3 text-xs font-semibold transition-colors sm:text-sm"
        :class="selectedType === filter
          ? 'border-brand-navy bg-brand-navy text-white'
          : 'border-border-soft bg-white text-brand-navy hover:border-brand-navy'"
        @click="selectedType = filter"
      >
        {{ filter }}
      </button>
    </div>

    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <NormativeCard v-for="document in filteredDocuments" :key="document.id" :document="document" />
      <p v-if="!filteredDocuments.length" role="status" class="col-span-full rounded-card border border-border-soft bg-white p-6 text-sm text-muted">
        No hay documentos disponibles en esta categoría.
      </p>
    </div>
  </div>
</template>
