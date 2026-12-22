<script setup lang="ts">
export interface SitdMissingRow {
  key: string;
  color: string;
  title: string;
  text: string;
  /** Cifra de la derecha y su unidad: «517,6» «millones de Bs», «0» «obras», «—» «por incorporar». */
  value: string;
  unit: string;
}
defineProps<{ rows: readonly SitdMissingRow[] }>();
</script>

<template>
  <SitdSection v-if="rows.length" title="Lo que todavía falta" lede="Temas sin obras, obras detenidas y datos que aún no se tienen.">
    <ul class="mt-5 border-t-[1.5px] border-[#1D2532]">
      <li v-for="row in rows" :key="row.key" class="grid grid-cols-[1rem_minmax(0,1fr)_auto] gap-x-4 border-b border-[#D5D7D9] py-5">
        <span class="mt-1.5 size-3 rounded-full" :style="{ background: row.color }" aria-hidden="true" />
        <span class="min-w-0">
          <b class="block text-[16px] font-semibold text-[#1D2532]">{{ row.title }}</b>
          <span class="mt-1 block text-[15px] leading-snug text-[#3E444D]">{{ row.text }}</span>
        </span>
        <span class="text-right">
          <b class="block text-[15px] font-semibold tabular-nums text-[#1D2532]">{{ row.value }}</b>
          <span class="block text-[13px] text-[#5E636B]">{{ row.unit }}</span>
        </span>
      </li>
    </ul>
  </SitdSection>
</template>
