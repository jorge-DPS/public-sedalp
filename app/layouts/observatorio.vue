<template>
  <div class="sitd-wide flex min-h-screen flex-col">
    <AppHeader />
    <main id="observatorio-simred" class="min-w-0 flex-1 bg-white text-heading">
      <slot />
    </main>
    <AppFooter />
  </div>
</template>
