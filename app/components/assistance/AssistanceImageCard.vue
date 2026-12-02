<script setup lang="ts">
import { ArrowRight, ArrowUpRight } from "@lucide/vue";
import type { AssistanceItem } from "~/types/assistance";

withDefaults(defineProps<{ item: AssistanceItem; preview?: boolean }>(), { preview: false });
</script>

<template>
  <article class="min-w-0 overflow-hidden rounded-card border border-border-soft bg-white">
    <div :class="preview ? 'aspect-[4/3] overflow-hidden bg-surface-soft' : 'bg-surface-soft'">
      <NuxtImg
        :src="item.image"
        :alt="item.alt"
        width="800"
        height="600"
        sizes="100vw sm:50vw lg:33vw"
        quality="86"
        format="webp"
        loading="lazy"
        class="w-full"
        :class="preview ? 'h-full object-cover object-top' : 'h-auto'"
      />
    </div>

    <div class="flex flex-col items-start gap-2 border-t border-border-soft px-4 py-3 sm:px-5">
      <h3 class="text-base font-semibold">{{ item.title }}</h3>
      <NuxtLink
        v-if="preview"
        :to="'/asistencia-tecnica#material-' + item.id"
        class="inline-flex min-h-11 items-center gap-2 rounded-button text-sm font-semibold text-brand-navy underline-offset-4 hover:underline"
        :aria-label="'Ver material de ' + item.title.toLowerCase()"
      >
        Ver material <ArrowRight :size="16" :stroke-width="1.75" aria-hidden="true" />
      </NuxtLink>
      <a
        v-else
        :href="item.image"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex min-h-11 items-center gap-2 rounded-button text-sm font-semibold text-brand-navy underline-offset-4 hover:underline"
        :aria-label="'Ampliar material de ' + item.title.toLowerCase() + ' (abre en otra pestaña)'"
      >
        Ampliar material <ArrowUpRight :size="16" :stroke-width="1.75" aria-hidden="true" />
      </a>
    </div>
  </article>
</template>
