<script setup lang="ts" generic="T extends string | number">
/** Botones para elegir una opción entre pocas. */
defineProps<{ label: string; options: { value: T; label: string }[] }>();
const chosen = defineModel<T>({ required: true });
</script>

<template>
  <div role="group" :aria-label="label" class="inline-flex rounded-button border border-brand-navy">
    <button
      v-for="option in options" :key="option.value" type="button" :aria-pressed="option.value === chosen"
      :class="['min-h-11 px-4 text-[15px] tabular-nums first:rounded-l-[5px] last:rounded-r-[5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-copper sm:px-5', option.value === chosen ? 'bg-brand-navy font-semibold text-white' : 'text-brand-navy hover:bg-brand-cream']"
      @click="chosen = option.value"
    >{{ option.label }}</button>
  </div>
</template>
