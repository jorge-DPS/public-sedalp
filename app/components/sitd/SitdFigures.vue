<script setup lang="ts">
export interface SitdFigure {
  key: string;
  value: string;
  detail: string;
  /** Punto de color junto a la cifra (rojo detenidas, gris sin obras o sin datos). */
  dot?: string;
  /** Anillo: parte (0 a 1) y color del semáforo; «value» va dentro. */
  ring?: { share: number; color: string };
}
defineProps<{ items: readonly SitdFigure[] }>();

const R = 44;
const C = 2 * Math.PI * R;
</script>

<template>
  <dl class="mt-8 grid gap-y-7 sm:grid-cols-3">
    <div
      v-for="(item, index) in items"
      :key="item.key"
      :class="['min-w-0 sm:pr-7', index > 0 ? 'sm:border-l sm:border-[#D5D7D9] sm:pl-7' : '']"
    >
      <dt class="sr-only">{{ item.detail }}</dt>
      <dd v-if="item.ring" class="relative size-[104px]">
        <svg viewBox="0 0 104 104" class="size-full" aria-hidden="true">
          <circle cx="52" cy="52" :r="R" fill="none" stroke="#DFE1E3" stroke-width="10" />
          <circle
            v-if="item.ring.share > 0"
            cx="52" cy="52" :r="R" fill="none" :stroke="item.ring.color" stroke-width="10"
            :stroke-dasharray="`${item.ring.share * C} ${C}`" transform="rotate(-90 52 52)"
          />
        </svg>
        <span class="absolute inset-0 flex items-center justify-center text-[22px] font-semibold tabular-nums text-[#1D2532]">{{ item.value }}</span>
      </dd>
      <dd v-else class="flex items-center gap-3 text-[48px] font-semibold leading-none tabular-nums text-[#1D2532]">
        <span v-if="item.dot" class="size-3 shrink-0 rounded-full" :style="{ background: item.dot }" aria-hidden="true" />{{ item.value }}
      </dd>
      <dd class="mt-3 max-w-[17rem] text-[15px] leading-snug text-[#3E444D]">{{ item.detail }}</dd>
    </div>
  </dl>
</template>
