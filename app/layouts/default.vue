<template>
  <div class="flex min-h-screen flex-col">
    <a
      href="#contenido"
      class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-button focus:bg-brand-navy focus:px-4 focus:py-3 focus:text-white"
    >
      Ir al contenido principal
    </a>

    <AppHeader />

    <main id="contenido" tabindex="-1" class="flex-1 scroll-mt-20">
      <slot />
    </main>

    <AppFooter />
  </div>
</template>
