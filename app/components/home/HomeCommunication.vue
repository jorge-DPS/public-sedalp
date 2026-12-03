<script setup lang="ts">
const { data: response, status, error, refresh } = await usePublicNews({ per_page: 4 });
const news = computed(() => response.value?.data ?? []);
const { selectedSlug, openNews, closeNews } = useNewsModal();
</script>

<template>
  <section id="comunicacion" class="scroll-mt-24 bg-white py-8 sm:py-11" aria-labelledby="communication-title">
    <AppContainer>
      <div class="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-border-soft pb-2">
        <h2 id="communication-title" class="text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">Noticias</h2>
        <NuxtLink
          to="/news"
          class="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-semibold text-heading underline-offset-4 hover:underline"
        >
          <span>Todas las noticias</span>
          <NewsIcon name="arrow" class="size-4 text-brand-copper-dark" />
        </NuxtLink>
      </div>
      <p v-if="status === 'pending'" role="status" class="py-3 text-sm text-muted">Cargando noticias…</p>
      <div v-else-if="error" role="alert" class="flex flex-wrap items-center gap-x-4 py-2">
        <p class="text-sm text-muted">No se pudieron cargar las noticias.</p>
        <button type="button" class="min-h-11 text-sm font-semibold text-heading underline underline-offset-4" @click="refresh()">Reintentar</button>
      </div>
      <HomeNewsGrid v-else-if="news.length" :items="news" @open="openNews" />
      <p v-else class="py-3 text-sm text-muted">Aún no hay noticias publicadas.</p>
    </AppContainer>
    <ClientOnly>
      <LazyNewsModal v-if="selectedSlug" :key="selectedSlug" :slug="selectedSlug" @close="closeNews" />
    </ClientOnly>
  </section>
</template>
