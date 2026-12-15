<script setup lang="ts">
defineProps<{ items: readonly { title: string; detail: string }[] }>();
</script>

<template>
  <SimredSection v-if="items.length" title="Lo que todavía falta">
    <ul class="mt-4 border-t border-brand-navy">
      <li v-for="item in items" :key="item.title" class="flex items-start gap-4 border-b border-border-soft py-4 text-[13.5px] leading-relaxed text-[#3E444D]">
        <SimredTrafficLight class="mt-1" label="sin datos" />
        <p><b class="font-semibold text-heading">{{ item.title }}</b> {{ item.detail }}</p>
      </li>
    </ul>
  </SimredSection>
</template>
