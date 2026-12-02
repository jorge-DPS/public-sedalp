<script setup lang="ts">
import { Eye, Flag, Target } from "@lucide/vue";
import type { InstitutionalPillarIcon } from "~/config/home";

defineProps<{ title: string; description: string; icon: InstitutionalPillarIcon }>();

const icons = { mission: Target, vision: Eye, objective: Flag };
</script>

<template>
  <article class="border-t border-border-soft pt-5">
    <div class="flex items-center gap-3">
      <component :is="icons[icon]" :size="22" :stroke-width="1.65" class="shrink-0 text-brand-copper-dark" aria-hidden="true" />
      <h3 class="text-xl font-semibold tracking-tight">{{ title }}</h3>
    </div>
    <p class="mt-3 max-w-[53ch] text-sm leading-7 text-body">{{ description }}</p>
  </article>
</template>
