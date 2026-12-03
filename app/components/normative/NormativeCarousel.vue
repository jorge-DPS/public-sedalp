<script setup lang="ts">
import type { NormativeDocument } from "~/types/normative";

const props = defineProps<{ documents: NormativeDocument[] }>();
const filters = ["Todos", "Ley", "Normativa", "Guía", "Documento técnico"] as const;
const selectedType = shallowRef<(typeof filters)[number]>("Todos");
const filteredDocuments = computed(() =>
  selectedType.value === "Todos"
    ? props.documents
    : props.documents.filter((document) => document.type === selectedType.value)
);
</script>

<template>
  <div class="min-w-0">
    <div class="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1" role="group" aria-label="Filtrar documentos por tipo">
      <button
        v-for="filter in filters"
        :key="filter"
        type="button"
        :aria-pressed="selectedType === filter"
        class="min-h-11 border-b-2 px-1.5 text-sm font-semibold transition-colors hover:border-brand-copper-dark"
        :class="selectedType === filter ? 'border-brand-copper-dark text-heading' : 'border-transparent text-body'"
        @click="selectedType = filter"
      >
        {{ filter }}
      </button>
    </div>

    <ul v-if="filteredDocuments.length" class="divide-y divide-border-soft border-y border-border-soft">
      <li v-for="document in filteredDocuments" :key="document.id">
        <NormativeCard :document="document" />
      </li>
    </ul>
    <p v-else role="status" class="border-y border-border-soft py-3 text-sm text-muted">
      No hay documentos disponibles en esta categoría.
    </p>
  </div>
</template>
