<script setup lang="ts">
const mapSection = useTemplateRef<HTMLDivElement>("mapSection");
const visible = ref(false);
let observer: IntersectionObserver | undefined;

onMounted(() => {
  if (!mapSection.value) return;
  if (!("IntersectionObserver" in window)) {
    visible.value = true;
    return;
  }

  observer = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return;
    visible.value = true;
    observer?.disconnect();
  }, { rootMargin: "240px" });
  observer.observe(mapSection.value);
});

onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <section id="simred" class="scroll-mt-24 bg-surface-soft py-12 lg:py-16" aria-labelledby="home-simred-title">
    <AppContainer>
      <div class="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3.5fr)] lg:items-start lg:gap-12">
        <div class="border-t-2 border-brand-copper pt-5 lg:mt-10 lg:pt-7">
          <h2 id="home-simred-title" class="text-4xl font-bold leading-none text-brand-navy sm:text-5xl lg:text-6xl">
            SIMRED
          </h2>
          <p class="mt-3 max-w-[24rem] text-lg font-semibold leading-snug text-heading sm:text-xl">
            Sistema de Información Municipal y Regional
          </p>
          <p class="mt-4 max-w-[26rem] text-sm leading-relaxed text-body sm:text-base">
            Consulta información territorial, socioeconómica y de gestión pública de La Paz para la planificación departamental y municipal.
          </p>

          <BaseButton
            to="/simred"
            variant="dark"
            class="mt-6 hover:bg-brand-navy/85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-navy"
          >
            Ingresar a SIMRED <span aria-hidden="true">→</span>
          </BaseButton>
        </div>

        <div ref="mapSection" class="min-w-0">
          <ClientOnly>
            <LazyHomeTerritoryMap v-if="visible" />
            <p v-else class="home-map-placeholder">Delimitaciones territoriales de La Paz</p>
            <template #fallback>
              <p class="home-map-placeholder">Delimitaciones territoriales de La Paz</p>
            </template>
          </ClientOnly>
          <noscript class="mt-2 block text-sm text-body">Activa JavaScript para consultar el mapa.</noscript>
        </div>
      </div>
    </AppContainer>
  </section>
</template>

<style scoped>
@reference "../../assets/css/main.css";

.home-map-placeholder {
  @apply grid h-[clamp(20rem,49vw,29rem)] place-items-center border border-border-soft bg-brand-cream p-4 text-center text-sm text-body;
}
</style>
