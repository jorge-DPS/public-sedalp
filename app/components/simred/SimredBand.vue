<script setup lang="ts">
defineProps<{ title: string; facts: readonly (string | false | undefined | null)[] }>();
</script>

<template>
  <header class="-mx-5 mt-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 bg-[#2F5E45] px-5 py-4 text-white sm:-mx-8 sm:px-8 xl:-mx-12 xl:px-12">
    <h1 class="text-[20px] font-semibold leading-tight text-white tracking-[-0.01em] sm:text-[22px]">{{ title }}</h1>
    <p class="text-[12.5px] text-white">{{ facts.filter(Boolean).join(" · ") }}</p>
  </header>
</template>
