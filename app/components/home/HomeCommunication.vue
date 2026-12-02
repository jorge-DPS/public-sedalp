<script setup lang="ts">
const { data: response, status, error, refresh } = await usePublicNews({ per_page: 4 });
const news = computed(() => response.value?.data ?? []);
const { selectedSlug, openNews, closeNews } = useNewsModal();
</script>

<template>
  <section id="comunicacion" class="section-spacing scroll-mt-20 bg-white" aria-labelledby="communication-title">
    <AppContainer>
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end lg:mb-8">
        <div class="max-w-2xl">
          <h2 id="communication-title" class="text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">
            Noticias
          </h2>
          <p class="mt-3 max-w-xl text-sm leading-7 text-body sm:text-base">
            Noticias, actividades y avances institucionales que conectan a SEDALP con los municipios y regiones del departamento de La Paz.
          </p>
        </div>
        <NuxtLink
          to="/news"
          class="inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-button text-sm font-semibold text-brand-navy underline-offset-4 hover:underline"
        >
          <span>Todas las noticias</span>
          <NewsIcon name="arrow" class="size-4 text-brand-copper-dark" />
        </NuxtLink>
      </div>
      <div v-if="status === 'pending'" role="status" class="grid gap-5 lg:grid-cols-[1.2fr_1fr] lg:gap-7">
        <span class="sr-only">Cargando noticias...</span>
        <div class="min-h-[28rem] animate-pulse rounded-card bg-brand-cream/70" aria-hidden="true" />
        <div class="grid gap-4" aria-hidden="true">
          <div v-for="index in 3" :key="index" class="min-h-32 animate-pulse rounded-card bg-brand-cream/70" />
        </div>
      </div>
      <div v-else-if="error" role="alert" class="rounded-card border border-brand-navy/10 bg-surface-soft px-6 py-10 text-center">
        <p class="text-sm text-muted">No se pudieron cargar las noticias.</p>
        <button type="button" class="mt-4 min-h-11 rounded-button border border-brand-navy/25 px-4 text-sm font-semibold text-heading hover:border-brand-navy" @click="refresh()">Reintentar</button>
      </div>
      <HomeNewsGrid v-else-if="news.length" :items="news" @open="openNews" />
      <p v-else class="rounded-card bg-surface-soft px-6 py-10 text-center text-sm text-muted">Aún no hay noticias publicadas.</p>
    </AppContainer>
    <ClientOnly>
      <LazyNewsModal v-if="selectedSlug" :key="selectedSlug" :slug="selectedSlug" @close="closeNews" />
    </ClientOnly>
  </section>
</template>
