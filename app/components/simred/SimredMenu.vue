<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router";

export interface SimredMenuItem {
  key: string | number;
  label: string;
  to?: RouteLocationRaw;
  detail?: string;
  dot?: string;
  active?: boolean;
  /** Encabezado de grupo, no navegable. */
  heading?: boolean;
}

const props = withDefaults(defineProps<{
  label: string;
  items: readonly SimredMenuItem[];
  align?: "left" | "right";
  wide?: boolean;
  triggerClass?: string;
}>(), { align: "left", wide: false, triggerClass: "" });

const open = ref(false);
const root = useTemplateRef<HTMLElement>("root");
const id = useId();

function close(): void {
  open.value = false;
}

function onDocument(event: Event): void {
  if (open.value && root.value && !root.value.contains(event.target as Node)) close();
}

function onKey(event: KeyboardEvent): void {
  if (event.key === "Escape" && open.value) {
    close();
    root.value?.querySelector("button")?.focus();
  }
}

onMounted(() => {
  document.addEventListener("pointerdown", onDocument);
  document.addEventListener("keydown", onKey);
});
onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", onDocument);
  document.removeEventListener("keydown", onKey);
});

const route = useRoute();
watch(() => route.fullPath, close);
const hasItems = computed(() => props.items.some((item) => !item.heading));
</script>

<template>
  <div ref="root" :class="['inline-flex', wide ? 'static sm:relative' : 'relative']">
    <button
      type="button"
      :class="['inline-flex items-center gap-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-copper', triggerClass]"
      :aria-expanded="open"
      :aria-controls="id"
      :disabled="!hasItems"
      @click="open = !open"
    >
      <slot>{{ label }}</slot>
      <span v-if="hasItems" class="text-[10px] text-brand-copper-dark" aria-hidden="true">▾</span>
    </button>
    <div
      v-show="open"
      :id="id"
      :class="[
        'absolute top-full z-[1200] mt-1 max-h-[70vh] overflow-y-auto border border-border-soft bg-white py-1 text-left',
        align === 'right' ? 'right-0' : 'left-0',
        wide ? 'w-[min(92vw,26rem)]' : 'w-[min(88vw,17rem)]',
      ]"
    >
      <template v-for="item in items" :key="item.key">
        <p v-if="item.heading" class="px-4 pb-1 pt-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-brand-copper-dark">{{ item.label }}</p>
        <NuxtLink
          v-else-if="item.to"
          :to="item.to"
          :aria-current="item.active ? 'page' : undefined"
          :class="['flex items-baseline gap-3 px-4 py-2 text-[13px] text-heading hover:bg-surface-soft focus-visible:bg-surface-soft focus-visible:outline-none', item.active ? 'bg-[#E9EFEA] font-semibold' : '']"
          @click="close"
        >
          <span v-if="item.dot" class="size-2 shrink-0 translate-y-[-1px] rounded-full" :style="{ background: item.dot }" aria-hidden="true" />
          <span class="min-w-0 flex-1">{{ item.label }}</span>
          <span v-if="item.detail" class="shrink-0 text-[12px] text-body">{{ item.detail }}</span>
        </NuxtLink>
      </template>
    </div>
  </div>
</template>
