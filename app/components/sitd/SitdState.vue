<script setup lang="ts">
/** Carga, error con reintento o el contenido, para un bloque que depende de una consulta. */
defineProps<{ ready: boolean; status: string; what: string }>();
defineEmits<{ retry: [] }>();
</script>

<template>
  <slot v-if="ready" />
  <div v-else-if="status === 'error'" role="alert">
    <p>No se pudo consultar {{ what }}.</p>
    <button type="button" class="mt-2 min-h-11 font-semibold underline underline-offset-4" @click="$emit('retry')">Reintentar</button>
  </div>
  <p v-else role="status">Cargando {{ what }}…</p>
</template>
