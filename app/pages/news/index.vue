<script setup lang="ts">
import { ChevronLeft, ChevronRight, Search } from "@lucide/vue";

const route = useRoute();
const router = useRouter();

const searchTerm = computed(() => typeof route.query.search === "string" ? route.query.search.trim().slice(0, 150) : "");
const page = computed(() => {
  const value = Number(route.query.page);
  return Number.isSafeInteger(value) && value > 0 ? value : 1;
});
const search = ref(searchTerm.value);
watch(searchTerm, (value) => { search.value = value; });

const { data: response, status, error, refresh } = await usePublicNews(() => ({
  page: page.value,
  per_page: 12,
  search: searchTerm.value || undefined,
}));
const news = computed(() => response.value?.data ?? []);
const meta = computed(() => response.value?.meta);
const { selectedSlug, openNews, closeNews } = useNewsModal();

const submitSearch = () => router.push({
  path: "/news",
  query: { search: search.value.trim() || undefined },
});
const pageLink = (value: number) => ({
  path: "/news",
  query: { search: searchTerm.value || undefined, page: value > 1 ? value : undefined },
});

useSeoMeta({
  title: "Noticias",
  description: "Noticias y actividades institucionales del Servicio Departamental de Autonomías de La Paz.",
});
</script>

<template>
  <div>
    <NewsHero />
    <section class="section-spacing bg-white" aria-labelledby="news-list-title">
      <AppContainer>
        <div class="flex flex-col gap-6 border-b border-border-soft pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="news-list-title" class="text-3xl font-semibold tracking-[-0.045em] sm:text-4xl">Últimas noticias</h2>
            <p v-if="meta && status === 'success'" class="mt-2 text-sm text-muted" role="status">
              {{ meta.total }} {{ meta.total === 1 ? 'noticia disponible' : 'noticias disponibles' }}
            </p>
          </div>
          <form role="search" class="flex w-full gap-2 md:max-w-md" @submit.prevent="submitSearch">
            <label class="relative block min-w-0 flex-1">
              <span class="sr-only">Buscar noticias</span>
              <input v-model="search" type="search" maxlength="150" placeholder="Buscar por título"
                class="h-12 w-full rounded-button border border-brand-navy/35 bg-white px-4 text-sm text-heading placeholder:text-muted focus:border-brand-navy" />
            </label>
            <button type="submit" class="inline-flex min-h-12 items-center gap-2 rounded-button bg-brand-navy px-4 text-sm font-semibold text-white hover:bg-[#354155]">
              <Search :size="16" :stroke-width="1.75" aria-hidden="true" /> Buscar
            </button>
          </form>
        </div>
        <div class="mt-7 sm:mt-9">
          <p v-if="status === 'pending'" role="status" class="rounded-card border border-border-soft bg-surface-soft p-6 text-sm text-muted">Cargando noticias…</p>
          <div v-else-if="error" role="alert" class="rounded-card border border-border-soft bg-surface-soft p-6">
            <p class="text-sm text-muted">No se pudieron cargar las noticias.</p>
            <BaseButton variant="outline" class="mt-4" @click="refresh()">Reintentar</BaseButton>
          </div>
          <template v-else>
            <NewsGrid v-if="news.length" :items="news" @open="openNews" />
            <div v-else class="rounded-card border border-border-soft bg-surface-soft p-6">
              <h3 class="text-lg font-bold text-heading">{{ searchTerm ? 'No encontramos noticias' : 'Aún no hay noticias en esta página' }}</h3>
              <p class="mt-2 text-sm text-muted">{{ searchTerm ? 'Intenta realizar la búsqueda utilizando otras palabras.' : 'Las noticias aparecerán aquí cuando estén disponibles.' }}</p>
              <NuxtLink v-if="searchTerm || page > 1" to="/news" class="mt-5 inline-flex min-h-11 items-center text-sm font-semibold text-brand-navy underline">Ver todas las noticias</NuxtLink>
            </div>
            <nav v-if="meta && meta.last_page > 1" aria-label="Paginación de noticias" class="mt-10 flex flex-wrap items-center justify-center gap-4 border-t border-border-soft pt-8">
              <NuxtLink v-if="page > 1" :to="pageLink(Math.min(page - 1, meta.last_page))" class="inline-flex min-h-11 items-center gap-1 rounded-button border border-border-soft px-3 text-sm font-semibold text-heading hover:border-brand-navy"><ChevronLeft :size="16" aria-hidden="true" /> Anterior</NuxtLink>
              <span class="text-sm text-muted">Página {{ meta.current_page }} de {{ meta.last_page }}</span>
              <NuxtLink v-if="page < meta.last_page" :to="pageLink(page + 1)" class="inline-flex min-h-11 items-center gap-1 rounded-button border border-border-soft px-3 text-sm font-semibold text-heading hover:border-brand-navy">Siguiente <ChevronRight :size="16" aria-hidden="true" /></NuxtLink>
            </nav>
          </template>
        </div>
      </AppContainer>
    </section>
    <ClientOnly>
      <LazyNewsModal v-if="selectedSlug" :key="selectedSlug" :slug="selectedSlug" @close="closeNews" />
    </ClientOnly>
  </div>
</template>
