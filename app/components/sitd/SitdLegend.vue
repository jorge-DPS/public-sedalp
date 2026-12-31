<script setup lang="ts">
defineProps<{ series: { label: string; tone: string }[] }>();
</script>

<template>
  <p class="mt-2.5 flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-body" aria-hidden="true">
    <span v-for="item in series" :key="item.label" class="flex items-center gap-2"><span :class="['size-3', item.tone]" />{{ item.label }}</span>
  </p>
</template>
