<script setup lang="ts">
import { ArrowLeft } from "@lucide/vue";

definePageMeta({ key: (route) => route.path });

const route = useRoute();
const { data: news, error, status, refresh } = await usePublicNewsDetail(() => String(route.params.slug));

if (error.value?.statusCode === 404) {
  throw createError({ statusCode: 404, statusMessage: "Noticia no encontrada" });
}

useSeoMeta({
  title: () => news.value?.title ?? "Noticias",
  description: () => news.value?.excerpt,
  ogImage: () => news.value?.images[0]?.url,
  ogType: "article",
});
</script>

<template>
  <div class="section-spacing bg-white">
    <AppContainer>
      <div class="mx-auto max-w-[52rem]">
        <NuxtLink to="/news" class="inline-flex min-h-11 items-center gap-2 rounded-button text-sm font-semibold text-brand-navy underline-offset-4 hover:underline">
          <ArrowLeft :size="17" :stroke-width="1.75" aria-hidden="true" /> Volver a noticias
        </NuxtLink>
        <p v-if="status === 'pending'" role="status" class="my-8 rounded-card border border-border-soft bg-surface-soft p-6 text-muted">Cargando noticia…</p>
        <div v-else-if="error" role="alert" class="my-8 rounded-card border border-border-soft bg-surface-soft p-6">
          <h1 class="text-xl font-semibold">No se pudo cargar la noticia</h1>
          <BaseButton variant="outline" class="mt-4" @click="refresh()">Reintentar</BaseButton>
        </div>
        <article v-else-if="news">
          <header class="mt-6 border-b border-border-soft pb-7 sm:mt-8 sm:pb-9">
            <time :datetime="news.publishedAt" class="text-sm font-medium text-muted">{{ formatDate(news.publishedAt) }}</time>
            <h1 class="mt-3 text-balance text-3xl font-semibold leading-tight tracking-[-0.055em] sm:text-5xl">{{ news.title }}</h1>
            <p v-if="news.subtitle" class="mt-4 max-w-[65ch] text-base leading-7 text-body sm:text-lg sm:leading-8">{{ news.subtitle }}</p>
          </header>
          <div v-if="news.images.length" class="mt-7"><NewsImageCarousel :images="news.images" /></div>
          <RichText :document="news.content" class="mx-auto mt-7 max-w-[68ch] leading-8 text-body sm:mt-9" />
          <div v-if="news.videos.length" class="mt-10 border-t border-border-soft pt-8">
            <NewsVideoList :videos="news.videos" heading-level="h2" />
          </div>
        </article>
      </div>
    </AppContainer>
  </div>
</template>
