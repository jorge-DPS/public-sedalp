<script setup lang="ts">
import { ArrowUpRight, Menu, X } from "@lucide/vue";
import { mainNavigation } from "~/config/navigation";

const route = useRoute();
const { isNavigationReady, isMenuOpen, isScrolled, closeMenu, toggleMenu } = useHeader();
const menuToggle = ref<HTMLButtonElement>();
const navigationId = useId();

function isActive(to: string): boolean {
  return route.path === to || (to !== "/" && route.path.startsWith(to + "/"));
}

function closeAndReturnFocus(): void {
  if (isMenuOpen.value) {
    closeMenu();
    menuToggle.value?.focus();
  }
}

watch(() => route.fullPath, () => {
  if (!isMenuOpen.value) {
    return;
  }

  closeMenu();

  if (!route.hash) {
    void nextTick(() => document.getElementById("contenido")?.focus({ preventScroll: true }));
  }
});
</script>

<template>
  <header
    class="site-header sticky top-0 z-50 border-b border-border-soft bg-white"
    :class="{ 'shadow-header': isScrolled }"
    @keydown.esc="closeAndReturnFocus"
  >
    <AppContainer class="site-header-inner flex min-h-[4.75rem] items-center justify-between gap-4">
      <NuxtLink to="/" class="flex shrink-0 items-center gap-3" aria-label="Inicio de SEDALP">
        <BrandLogo class="w-24 sm:w-28" variant="navy" alt="" eager />
        <span class="border-l border-border-soft pl-3 text-base font-semibold tracking-tight text-brand-navy">SEDALP</span>
      </NuxtLink>

      <button
        ref="menuToggle"
        type="button"
        class="site-menu-trigger inline-flex size-11 items-center justify-center rounded-button border border-border-soft text-brand-navy hover:bg-brand-cream disabled:opacity-60 lg:hidden"
        :disabled="!isNavigationReady"
        :aria-expanded="isMenuOpen"
        :aria-controls="navigationId"
        :aria-label="isMenuOpen ? 'Cerrar menú' : 'Abrir menú'"
        @click="toggleMenu"
      >
        <X v-if="isMenuOpen" :size="22" :stroke-width="1.75" aria-hidden="true" />
        <Menu v-else :size="22" :stroke-width="1.75" aria-hidden="true" />
      </button>

      <nav
        :id="navigationId"
        aria-label="Navegación principal"
        class="site-navigation absolute inset-x-0 top-full max-h-[calc(100dvh-4.75rem)] flex-col overflow-y-auto border-b border-border-soft bg-white px-4 py-3 lg:static lg:flex lg:flex-row lg:items-center lg:gap-1 lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0"
        :class="isMenuOpen ? 'flex' : 'hidden'"
      >
        <NuxtLink
          v-for="item in mainNavigation"
          :key="item.to"
          :to="item.to"
          :aria-current="isActive(item.to) ? (route.path === item.to ? 'page' : 'location') : undefined"
          @click="route.fullPath === item.to && closeAndReturnFocus()"
          class="flex min-h-11 items-center rounded-button px-3 text-sm text-brand-navy hover:bg-surface-soft lg:px-3.5"
          :class="isActive(item.to) ? 'bg-surface-soft font-semibold underline decoration-brand-copper-dark decoration-2 underline-offset-6' : 'font-medium'"
        >
          {{ item.label }}
        </NuxtLink>
        <NuxtLink
          to="/#contacto"
          @click="route.fullPath === '/#contacto' && closeAndReturnFocus()"
          class="mt-2 inline-flex min-h-11 items-center gap-2 rounded-button border border-border-soft px-3 text-sm font-semibold text-brand-navy hover:border-brand-navy lg:mt-0 lg:ml-3 lg:px-3.5"
        >
          Contacto
          <ArrowUpRight :size="16" :stroke-width="1.75" aria-hidden="true" />
        </NuxtLink>
      </nav>
    </AppContainer>
  </header>
</template>

<style scoped>
@media (max-width: 63.99rem) and (scripting: none) {
  .site-header {
    position: static;
  }

  .site-header-inner {
    flex-wrap: wrap;
  }

  .site-menu-trigger {
    display: none;
  }

  .site-navigation {
    position: static;
    display: flex;
    flex-basis: 100%;
    max-height: none;
    padding: 0;
    border: 0;
  }
}
</style>
