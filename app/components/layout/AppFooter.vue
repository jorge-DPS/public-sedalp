<script setup lang="ts">
import { ArrowUp, MapPin } from "@lucide/vue";
import { footerContact, footerNavigation, footerResources } from "~/config/footer";

const currentYear = new Date().getFullYear();

function scrollToTop(): void {
  document.getElementById("contenido")?.focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
}
</script>

<template>
  <footer id="contacto" class="scroll-mt-20 bg-brand-navy text-white" aria-label="Información y contacto de SEDALP">
    <AppContainer>
      <div class="grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_0.8fr] lg:gap-12 lg:py-14">
        <div>
          <NuxtLink to="/" class="inline-flex items-center gap-3" aria-label="Inicio de SEDALP">
            <BrandLogo class="w-24" variant="white" alt="" />
            <span class="border-l border-white/25 pl-3 text-base font-semibold text-white">SEDALP</span>
          </NuxtLink>
          <p class="mt-3 max-w-[29ch] text-sm font-semibold leading-6 text-white">
            Servicio Departamental de Autonomías de La Paz
          </p>
          <p class="mt-2 max-w-[43ch] text-sm leading-6 text-white/75">
            Promovemos la autonomía, la descentralización y el desarrollo integral de los gobiernos autónomos municipales e indígena originarios del departamento de La Paz.
          </p>
        </div>

        <nav aria-labelledby="footer-navigation">
          <h2 id="footer-navigation" class="text-sm font-semibold text-white">Navegación</h2>
          <ul class="mt-4 grid gap-3">
            <li v-for="item in footerNavigation" :key="item.to">
              <NuxtLink :to="item.to" class="text-sm text-white/80 underline-offset-4 hover:underline">{{ item.label }}</NuxtLink>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-resources">
          <h2 id="footer-resources" class="text-sm font-semibold text-white">Recursos</h2>
          <ul class="mt-4 grid gap-3">
            <li v-for="item in footerResources" :key="item.to">
              <NuxtLink :to="item.to" class="text-sm text-white/80 underline-offset-4 hover:underline">{{ item.label }}</NuxtLink>
            </li>
          </ul>
        </nav>

        <div>
          <h2 class="text-sm font-semibold text-white">Contacto</h2>
          <address class="mt-4 grid gap-3 text-sm leading-6 text-white/80 not-italic">
            <p v-if="footerContact.location" class="flex items-center gap-2">
              <MapPin :size="16" :stroke-width="1.75" class="shrink-0 text-brand-copper" aria-hidden="true" /> {{ footerContact.location }}
            </p>
            <a v-if="footerContact.phone" :href="'tel:' + footerContact.phone" class="underline-offset-4 hover:underline">
              {{ footerContact.phone }}
            </a>
            <a v-if="footerContact.email" :href="'mailto:' + footerContact.email" class="break-words underline-offset-4 hover:underline">
              {{ footerContact.email }}
            </a>
          </address>
        </div>
      </div>

      <div class="flex flex-col gap-3 border-t border-white/15 py-5 text-xs text-white/75 sm:flex-row sm:items-center sm:justify-between">
        <p>© {{ currentYear }} Servicio Departamental de Autonomías de La Paz (SEDALP). Todos los derechos reservados.</p>
        <button type="button" class="inline-flex min-h-11 w-fit shrink-0 items-center gap-2 rounded-button font-medium text-white hover:underline" @click="scrollToTop">
          Volver arriba
          <ArrowUp :size="16" :stroke-width="1.75" aria-hidden="true" />
        </button>
      </div>
    </AppContainer>
  </footer>
</template>
