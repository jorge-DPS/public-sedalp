<script setup lang="ts">
/** Lista para elegir un territorio; es también el camino de teclado de los gráficos con barras que se eligen. */
defineProps<{ label: string; rows: { id: number; name: string }[] }>();
const chosen = defineModel<number>();
const field = useId();
</script>

<template>
  <div>
    <label :for="field" class="block text-sm font-semibold text-body">{{ label }}</label>
    <select :id="field" v-model="chosen" class="mt-1.5 min-h-11 w-full max-w-[300px] rounded-button border border-brand-navy bg-white px-3 text-base font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-copper">
      <option v-for="row in rows" :key="row.id" :value="row.id">{{ row.name }}</option>
    </select>
  </div>
</template>
