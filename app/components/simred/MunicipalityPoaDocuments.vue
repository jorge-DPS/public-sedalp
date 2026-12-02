<script setup lang="ts">
import { Download } from '@lucide/vue'
import type { MunicipalPoaDocument } from '~/types/municipal'

const props = defineProps<{ path: string }>()
const { public: { apiBase } } = useRuntimeConfig()
const { data: documents, pending, error, refresh } = usePublicCatalog<MunicipalPoaDocument>(props.path)
const base = apiBase.replace(/\/+$/, '') + props.path
</script>

<template>
  <p v-if="pending" class="mt-3 text-sm" role="status">Cargando documentos…</p>
  <div v-else-if="error" class="mt-3 text-sm" role="alert">
    <p>No se pudieron consultar los documentos.</p>
    <button type="button" class="min-h-11 font-semibold text-heading underline" @click="refresh()">Reintentar documentos</button>
  </div>
  <p v-else-if="!documents?.length" class="mt-3 text-sm" role="status">No hay documentos publicados para esta versión.</p>
  <ul v-else class="mt-2 divide-y divide-border-soft">
    <li v-for="item in documents" :key="item.id">
      <a :href="base + '/' + item.id + '/file'" class="inline-flex min-h-11 items-center gap-2 py-2 text-sm font-medium text-heading underline underline-offset-4">
        <Download class="size-4 shrink-0" aria-hidden="true" /> {{ item.title || item.original_filename || 'Descargar documento' }}
      </a>
    </li>
  </ul>
</template>
