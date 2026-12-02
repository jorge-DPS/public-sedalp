<script setup lang="ts">
import { ArrowRight, ChevronLeft, ChevronRight, Image, Play, X } from "@lucide/vue";

const icons = {
  arrow: ArrowRight,
  close: X,
  image: Image,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  play: Play,
};

defineProps<{ name: keyof typeof icons }>();
</script>

<template>
  <component :is="icons[name]" :stroke-width="1.75" aria-hidden="true" />
</template>
