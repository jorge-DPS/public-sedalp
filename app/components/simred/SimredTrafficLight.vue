<script setup lang="ts">
import { lightLabel, type TrafficLight } from "~/utils/simredFormat";

const props = defineProps<{ light?: TrafficLight; label?: string }>();
const colors: Record<TrafficLight, string> = { red: "#C4473C", amber: "#D9A033", green: "#3F9A63" };
const order: TrafficLight[] = ["red", "amber", "green"];
const text = computed(() => props.label ?? (props.light ? lightLabel[props.light] : "sin proyectos"));
</script>

<template>
  <span class="inline-flex h-[18px] shrink-0 items-center gap-[3px] rounded-full bg-brand-navy px-[4px]" role="img" :aria-label="'Semáforo: ' + text">
    <span
      v-for="item in order"
      :key="item"
      class="size-[11px] rounded-full"
      :style="{ background: item === light ? colors[item] : '#E8E6DF' }"
    />
  </span>
</template>
