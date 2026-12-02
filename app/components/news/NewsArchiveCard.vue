<script setup lang="ts">
import type { NewsSummary } from "~/types/news";

defineProps<{ news: NewsSummary }>();
const emit = defineEmits<{ open: [news: NewsSummary] }>();
</script>

<template>
  <article class="group relative isolate flex h-full flex-col overflow-hidden rounded-card border border-border-soft bg-white focus-within:ring-2 focus-within:ring-brand-copper-dark">
    <div class="aspect-[16/10] overflow-hidden bg-brand-cream">
      <NuxtImg
        v-if="news.coverImage"
        :src="news.coverImage.url"
        :alt="news.coverImage.alt"
        width="720"
        height="450"
        sizes="sm:100vw md:50vw xl:33vw"
        format="webp"
        quality="85"
        loading="lazy"
        class="h-full w-full object-cover"
      />
      <div v-else class="flex h-full items-center justify-center text-muted">
        <NewsIcon name="image" class="size-8" />
      </div>
    </div>
    <div class="flex flex-1 flex-col px-5 pt-4 pb-5 sm:px-6 sm:pt-5">
      <time :datetime="news.publishedAt" class="text-xs font-medium text-muted">{{ formatDate(news.publishedAt) }}</time>
      <h3 class="mt-2 text-lg font-semibold leading-snug tracking-[-0.025em] group-hover:underline">
        <button type="button" class="text-left after:absolute after:inset-0 after:z-10 focus-visible:outline-none focus-visible:shadow-none" aria-haspopup="dialog" @click="emit('open', news)">
          {{ news.title }}
        </button>
      </h3>
      <p v-if="news.excerpt" class="mt-3 mb-4 line-clamp-3 text-sm leading-6 text-body">{{ news.excerpt }}</p>
      <div class="mt-auto flex items-center justify-between gap-4 border-t border-border-soft pt-3 text-sm font-semibold text-brand-navy" aria-hidden="true">
        <span>Leer noticia</span>
        <NewsIcon name="arrow" class="size-4 text-brand-copper-dark" />
      </div>
    </div>
  </article>
</template>
