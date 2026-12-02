<script setup lang="ts">
interface Props {
  title: string;
  description?: string;
  centered?: boolean;
}

withDefaults(defineProps<Props>(), { centered: false });
</script>

<template>
  <div :class="['max-w-2xl', centered ? 'mx-auto text-center' : '']">
    <h2 class="text-balance text-3xl font-semibold tracking-[-0.045em] text-heading sm:text-4xl">
      {{ title }}
    </h2>
    <p v-if="description" class="mt-3 max-w-[65ch] text-sm leading-7 text-body sm:text-base">
      {{ description }}
    </p>
  </div>
</template>
