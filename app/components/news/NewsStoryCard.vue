<script setup lang="ts">
import type { NewsSummary } from "~/types/news";

withDefaults(defineProps<{ news: NewsSummary; featured?: boolean }>(), { featured: false });
const emit = defineEmits<{ open: [news: NewsSummary] }>();
</script>

<template>
  <article
    :class="[
      'group relative isolate min-w-0 rounded-card focus-within:ring-2 focus-within:ring-brand-copper-dark',
      featured ? 'flex h-full flex-col overflow-hidden border border-border-soft' : 'flex items-start gap-4 border-b border-border-soft py-4 sm:gap-5',
    ]"
  >
    <div :class="['shrink-0 overflow-hidden bg-brand-cream', featured ? 'aspect-[16/9] w-full' : 'size-20 rounded-card sm:size-24']">
      <NuxtImg
        v-if="news.coverImage"
        :src="news.coverImage.url"
        :alt="news.coverImage.alt"
        :width="featured ? 1000 : 240"
        :height="featured ? 562 : 240"
        :sizes="featured ? 'sm:100vw lg:55vw' : '96px'"
        format="webp"
        quality="86"
        loading="lazy"
        class="h-full w-full object-cover"
      />
      <div v-else class="flex h-full items-center justify-center text-muted">
        <NewsIcon name="image" class="size-6" />
      </div>
    </div>

    <div :class="['min-w-0', featured ? 'flex flex-1 flex-col p-5 sm:p-6' : 'flex-1']">
      <time :datetime="news.publishedAt" class="text-xs font-medium text-muted">{{ formatDate(news.publishedAt) }}</time>
      <h3 :class="['mt-2 font-semibold leading-snug tracking-tight group-hover:underline', featured ? 'text-xl sm:text-2xl' : 'text-base']">
        <button
          type="button"
          class="text-left after:absolute after:inset-0 after:z-10 focus-visible:outline-none focus-visible:shadow-none"
          aria-haspopup="dialog"
          @click="emit('open', news)"
        >
          {{ news.title }}
        </button>
      </h3>
      <p v-if="featured && news.excerpt" class="mt-3 line-clamp-3 text-sm leading-6 text-body">{{ news.excerpt }}</p>
      <div class="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-brand-navy" aria-hidden="true">
        <span>Leer noticia</span>
        <NewsIcon name="arrow" class="size-4 text-brand-copper-dark" />
      </div>
    </div>
  </article>
</template>
