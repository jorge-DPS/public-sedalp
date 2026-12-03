<script setup lang="ts">
import { ArrowUp } from "@lucide/vue";
import { footerContact, footerNavigation, footerResources } from "~/config/footer";

const currentYear = new Date().getFullYear();
</script>

<template>
  <footer id="contacto" class="scroll-mt-24 bg-brand-navy text-white" aria-label="Información y contacto de SEDALP">
    <AppContainer>
      <div class="grid grid-cols-2 gap-x-6 gap-y-7 py-8 sm:gap-x-8 lg:grid-cols-[1.4fr_1fr_1fr_0.8fr] lg:gap-x-12 lg:py-11">
        <div class="col-span-full lg:col-span-1">
          <NuxtLink to="/" class="inline-flex items-center gap-3" aria-label="Inicio de SEDALP">
            <BrandLogo class="w-24" variant="white" alt="" />
            <span class="border-l border-white/25 pl-3 text-base font-semibold text-white">SEDALP</span>
          </NuxtLink>
          <p class="mt-3 max-w-[32ch] text-sm leading-6 text-brand-cream">
            Servicio Departamental de Autonomías de La Paz
          </p>
        </div>

        <nav aria-labelledby="footer-navigation">
          <h2 id="footer-navigation" class="text-sm font-semibold text-white">Portal</h2>
          <ul class="mt-1.5">
            <li v-for="item in footerNavigation" :key="item.to">
              <NuxtLink :to="item.to" class="inline-flex min-h-11 items-center text-sm text-brand-cream underline-offset-4 hover:underline">{{ item.label }}</NuxtLink>
            </li>
          </ul>
        </nav>

        <nav aria-labelledby="footer-resources">
          <h2 id="footer-resources" class="text-sm font-semibold text-white">Documentos y servicio</h2>
          <ul class="mt-1.5">
            <li v-for="item in footerResources" :key="item.to">
              <NuxtLink :to="item.to" class="inline-flex min-h-11 items-center text-sm text-brand-cream underline-offset-4 hover:underline">{{ item.label }}</NuxtLink>
            </li>
          </ul>
        </nav>

        <div class="col-span-full lg:col-span-1">
          <h2 class="text-sm font-semibold text-white">Contacto</h2>
          <address class="mt-2 grid gap-2 text-sm leading-6 text-brand-cream not-italic">
            <p v-if="footerContact.location">{{ footerContact.location }}</p>
            <a v-if="footerContact.phone" :href="'tel:' + footerContact.phone" class="underline-offset-4 hover:underline">{{ footerContact.phone }}</a>
            <a v-if="footerContact.email" :href="'mailto:' + footerContact.email" class="break-words underline-offset-4 hover:underline">{{ footerContact.email }}</a>
          </address>
        </div>
      </div>

      <div class="flex flex-col gap-2 border-t border-white/20 py-3 text-xs text-brand-cream sm:flex-row sm:items-center sm:justify-between">
        <p>© {{ currentYear }} Servicio Departamental de Autonomías de La Paz. Todos los derechos reservados.</p>
        <a href="#contenido" class="inline-flex min-h-11 w-fit shrink-0 items-center gap-2 font-medium text-white hover:underline">
          Volver al contenido
          <ArrowUp :size="16" :stroke-width="1.75" aria-hidden="true" />
        </a>
      </div>
    </AppContainer>
  </footer>
</template>
