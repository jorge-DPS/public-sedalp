<script setup lang="ts">
/** Un tema: línea, dos dibujos y título; indicadores a la izquierda y gráficos a la derecha. */
defineProps<{ title: string }>();
</script>

<template>
  <section class="mt-16 border-t-2 border-brand-navy pt-7">
    <h3 class="flex items-center gap-4 text-2xl font-semibold leading-tight sm:text-[28px]"><span class="flex h-10 shrink-0 items-end gap-1.5" aria-hidden="true"><slot name="icons" /></span>{{ title }}</h3>
    <div class="mt-9 grid gap-x-16 gap-y-12 xl:grid-cols-[300px_minmax(0,1fr)]">
      <!-- En pantallas medianas, de a dos; el anillo ocupa la fila entera solo si queda impar. -->
      <div class="grid content-start gap-x-10 gap-y-[34px] sm:max-xl:grid-cols-2 sm:max-xl:[&>:first-child:nth-last-child(odd)]:col-span-2"><slot name="figures" /></div>
      <div class="grid min-w-0 content-start gap-[52px]"><slot /></div>
    </div>
  </section>
</template>
